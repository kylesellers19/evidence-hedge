"""Part A, step 4: purity and stability of the clusters at the chosen threshold.

Reference clusters: the primary population's clusters at the chosen
CLUSTER_DISTANCE (sweep-primary.json) that reach MIN_CLUSTER_SIZE ledger
documents. Ten reruns at that threshold: five seeds (the tie order permuted)
and five bootstrap resamples of the documents (with replacement; a document
drawn twice counts once; the candidate graph restricted to the points drawn).
For each reference cluster, up to PAIRS_MAX pairs of its distinct texts, drawn
with the seed; in each rerun, the share of the pairs whose two texts are both
present that sit in one cluster. Stability is the mean over the reruns that
hold at least one such pair; below STABILITY_MIN the cluster is excluded.
Purity: below PREDICATE_AGREEMENT_MIN the cluster is excluded. Excluded
clusters are counted, never merged.

    envs/spiced/.venv/bin/python scripts/given-claims/stability.py --runs     (launches the ten reruns)
    envs/spiced/.venv/bin/python scripts/given-claims/stability.py --read
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, REPORTS, SEED, write_json  # noqa: E402
from cluster import labels_at  # noqa: E402
from sweep import MIN_CLUSTER_SIZE, PREDICATE_AGREEMENT_MIN, context, predicate_pass  # noqa: E402

STABILITY_MIN = 0.70   # PROVISIONAL — not ratified
PAIRS_MAX = 300
SEEDS = [SEED + i for i in range(1, 6)]
BOOTS = [1, 2, 3, 4, 5]
PY = "/Users/betsylujan/Program_Devel/evidence-hedge-research/envs/spiced/.venv/bin/python"


def chosen_t() -> float:
    return json.loads((REPORTS / "sweep-primary.json").read_text())["chosen"]["t"]


def runs():
    t = chosen_t()
    here = Path(__file__).resolve().parent
    procs = []
    for s in SEEDS:
        procs.append(subprocess.Popen([PY, str(here / "cluster.py"), "link", "--pop", "primary", "--seed", str(s), "--dmax", str(t), "--tag", f"stab-s{s}"],
                                      stdout=open(DATA / f"stab-s{s}.log", "w"), stderr=subprocess.STDOUT))
    for b in BOOTS:
        procs.append(subprocess.Popen([PY, str(here / "cluster.py"), "link", "--pop", "primary", "--seed", str(SEED), "--boot", str(b), "--dmax", str(t), "--tag", f"stab-b{b}"],
                                      stdout=open(DATA / f"stab-b{b}.log", "w"), stderr=subprocess.STDOUT))
    for p in procs:
        p.wait()
    print("done", [p.returncode for p in procs])


def reference():
    hashes, hix, claims, heads, ledger_docs = context("primary")
    n = len(hashes)
    t = chosen_t()
    lab = labels_at(np.load(DATA / f"link-primary-s{SEED}.npy"), n, t)
    members = defaultdict(list)
    for i, c in enumerate(lab):
        members[int(c)].append(i)
    ref = {}
    for c, ms in members.items():
        docs = set().union(*(ledger_docs[i] for i in ms))
        if len(docs) >= MIN_CLUSTER_SIZE:
            ref[c] = ms
    return hashes, heads, ledger_docs, lab, ref, t


def read():
    hashes, heads, ledger_docs, lab, ref, t = reference()
    n = len(hashes)
    reruns = {}
    for name in [f"stab-s{s}" for s in SEEDS] + [f"stab-b{b}" for b in BOOTS]:
        m = np.load(DATA / f"{name}.npy")
        act = np.load(DATA / f"{name}-active.npy")
        reruns[name] = (labels_at(m, n, t), act, json.loads((DATA / f"{name}-meta.json").read_text()))
    out = {}
    for c, ms in sorted(ref.items(), key=lambda x: min(x[1])):
        rng = np.random.default_rng([SEED, min(ms)])
        if len(ms) * (len(ms) - 1) // 2 <= PAIRS_MAX:
            pairs = [(ms[i], ms[j]) for i in range(len(ms)) for j in range(i + 1, len(ms))]
        else:
            seen = set()
            while len(seen) < PAIRS_MAX:
                i, j = rng.choice(len(ms), 2, replace=False)
                seen.add((min(i, j), max(i, j)))
            pairs = [(ms[i], ms[j]) for i, j in sorted(seen)]
        shares = {}
        for name, (L, act, _) in reruns.items():
            P = [(a, b) for a, b in pairs if act[a] and act[b]]
            if P:
                shares[name] = sum(1 for a, b in P if L[a] == L[b]) / len(P)
        stab = float(np.mean(list(shares.values()))) if shares else None
        pur = predicate_pass(ms, heads)
        out[c] = {"texts": len(ms), "documents": len(set().union(*(ledger_docs[i] for i in ms))), "purity": round(pur, 4),
                  "stability": None if stab is None else round(stab, 4), "seedStability": _mean([v for k, v in shares.items() if "-s" in k]),
                  "bootStability": _mean([v for k, v in shares.items() if "-b" in k]), "pairs": len(pairs), "reruns": len(shares)}
    impure = [c for c, r in out.items() if r["purity"] < PREDICATE_AGREEMENT_MIN]
    unstable = [c for c, r in out.items() if r["stability"] is None or r["stability"] < STABILITY_MIN]
    excluded = set(impure) | set(unstable)
    kept = [c for c in out if c not in excluded]
    summary = {"t": t, "minClusterSize": MIN_CLUSTER_SIZE, "predicateAgreementMin": PREDICATE_AGREEMENT_MIN, "stabilityMin": STABILITY_MIN,
               "pairsMax": PAIRS_MAX, "seeds": SEEDS, "boots": BOOTS,
               "reruns": {k: v[2] for k, v in reruns.items()},
               "clustersAtMinSize": len(out), "impure": len(impure), "unstable": len(unstable), "impureAndUnstable": len(set(impure) & set(unstable)),
               "excluded": len(excluded), "excludedShare": round(len(excluded) / len(out), 4) if out else None, "kept": len(kept),
               "stabilityQuartiles": _q([r["stability"] for r in out.values() if r["stability"] is not None]),
               "seedStabilityQuartiles": _q([r["seedStability"] for r in out.values() if r["seedStability"] is not None]),
               "bootStabilityQuartiles": _q([r["bootStability"] for r in out.values() if r["bootStability"] is not None]),
               "purityQuartiles": _q([r["purity"] for r in out.values()]),
               "firstPassPredicateFailShare": round(len(impure) / len(out), 4) if out else None}
    (DATA / "stability-clusters.json").write_text(json.dumps({str(k): v for k, v in out.items()}))
    write_json(REPORTS / "stability.json", summary)
    print(json.dumps({k: v for k, v in summary.items() if k != "reruns"}, indent=1))


def _mean(v):
    return round(float(np.mean(v)), 4) if v else None


def _q(v):
    if not v:
        return None
    return [round(float(x), 4) for x in np.quantile(v, [0, 0.25, 0.5, 0.75, 1])]


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--runs", action="store_true")
    ap.add_argument("--read", action="store_true")
    a = ap.parse_args()
    if a.runs:
        runs()
    if a.read:
        read()
