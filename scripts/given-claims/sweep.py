"""Part A, step 3: the CLUSTER_DISTANCE sweep, 0.10 to 0.50 by 0.02.

At each threshold: recall on each validation set (a pair is a hit when its
two claims' texts sit in one cluster), with Wilson 95% intervals; the number
of clusters reaching MIN_CLUSTER_SIZE ledger documents; and the share of those
clusters that pass predicate agreement (PREDICATE_AGREEMENT_MIN of their
distinct texts share the modal predicate head).

Choice (the brief's rule): the largest threshold whose combined recall
(abstract-aec and press pooled) is at least RECALL_MIN and whose predicate
pass rate is at least PREDICATE_AGREEMENT_MIN. If none reaches RECALL_MIN, the
threshold at maximum recall, and every Part B–F output carries
"RECALL BELOW THRESHOLD (x.xx) — NOT INTERPRETABLE".

    envs/spiced/.venv/bin/python scripts/given-claims/sweep.py [--pop primary]
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, REPORTS, SEED, write_json  # noqa: E402
from cluster import labels_at, population  # noqa: E402

GRID = [round(0.10 + 0.02 * i, 2) for i in range(21)]
RECALL_MIN = 0.90
MIN_CLUSTER_SIZE = 3            # ledger documents. PROVISIONAL — not ratified
PREDICATE_AGREEMENT_MIN = 0.60  # PROVISIONAL — not ratified


def wilson(k: int, n: int, z: float = 1.959964):
    if n == 0:
        return None
    p = k / n
    den = 1 + z * z / n
    c = (p + z * z / (2 * n)) / den
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return [round(max(0.0, c - h), 4), round(min(1.0, c + h), 4)]


def context(pop: str):
    hashes, rows, claims = population(pop)
    hix = {h: i for i, h in enumerate(hashes)}
    order = json.loads((DATA / "embed-order.json").read_text())
    heads_all = json.loads((DATA / "heads.json").read_text())
    head_of = {h: heads_all[i] for i, h in enumerate(order)}
    heads = [head_of[h] for h in hashes]
    ledger_docs = defaultdict(set)
    for p, doc, unit, h in claims:
        if p == "ledger":
            ledger_docs[hix[h]].add(doc)
    return hashes, hix, claims, heads, ledger_docs


def point_of_pair(r, hix_by_hash16):
    return hix_by_hash16.get(r["a"][3]), hix_by_hash16.get(r["b"][3])


def clusters_at(lab, ledger_docs):
    members = defaultdict(list)
    for i, c in enumerate(lab):
        members[int(c)].append(i)
    return members


def predicate_pass(members, heads):
    cnt = Counter(heads[i] for i in members)
    top = cnt.most_common(1)[0][1]
    return top / len(members)


def main(pop: str):
    hashes, hix, claims, heads, ledger_docs = context(pop)
    n = len(hashes)
    h16 = {}
    for i, h in enumerate(hashes):
        h16.setdefault(h[:16], i)
    merges = np.load(DATA / f"link-{pop}-s{SEED}.npy")
    val = json.loads((DATA / "validation.json").read_text())
    sets = ["abstract-aec", "press", "neardup"] if pop == "primary" else ["abstract-peer"]
    pairs = {s: [point_of_pair(r, h16) for r in val[s]] for s in sets}
    rows = []
    for t in GRID:
        lab = labels_at(merges, n, t)
        row = {"t": t}
        for s in sets:
            P = [(a, b) for a, b in pairs[s] if a is not None and b is not None]
            hit = sum(1 for a, b in P if lab[a] == lab[b])
            row[s] = {"n": len(P), "hits": hit, "recall": round(hit / len(P), 4) if P else None, "ci": wilson(hit, len(P))}
        if pop == "primary":
            k = row["abstract-aec"]["hits"] + row["press"]["hits"]
            m = row["abstract-aec"]["n"] + row["press"]["n"]
            row["combined"] = {"n": m, "hits": k, "recall": round(k / m, 4), "ci": wilson(k, m)}
        mem = clusters_at(lab, ledger_docs)
        big = [ms for ms in mem.values() if len(set().union(*(ledger_docs[i] for i in ms))) >= MIN_CLUSTER_SIZE]
        passing = [ms for ms in big if predicate_pass(ms, heads) >= PREDICATE_AGREEMENT_MIN]
        row["clusters"] = len(mem)
        row["clustersAtMinSize"] = len(big)
        row["predicatePass"] = len(passing)
        row["predicatePassRate"] = round(len(passing) / len(big), 4) if big else None
        row["largestCluster"] = max((len(ms) for ms in big), default=0)
        rows.append(row)
        print(json.dumps({k: (v if not isinstance(v, dict) else v.get("recall")) for k, v in row.items()}), flush=True)
    out = {"pop": pop, "grid": GRID, "recallMin": RECALL_MIN, "minClusterSize": MIN_CLUSTER_SIZE, "predicateAgreementMin": PREDICATE_AGREEMENT_MIN, "rows": rows}
    if pop == "primary":
        ok = [r for r in rows if r["combined"]["recall"] >= RECALL_MIN and (r["predicatePassRate"] or 0) >= PREDICATE_AGREEMENT_MIN]
        reach = [r for r in rows if r["combined"]["recall"] >= RECALL_MIN]
        if ok:
            chosen = max(ok, key=lambda r: r["t"])
            out["chosen"] = {"t": chosen["t"], "case": 1, "rule": "largest t with combined recall >= 0.90 and predicate pass rate >= 0.60", "interpretable": True, "stamp": None}
        elif reach:
            # Recall reached, purity never: the smallest t that reaches recall
            # holds the most purity (standing rule 4). Impure clusters are
            # excluded from B-F either way.
            chosen = reach[0]
            out["chosen"] = {"t": chosen["t"], "case": 2, "rule": "no t met both bars; recall >= 0.90 reached but predicate pass rate never >= 0.60: the smallest t reaching recall", "interpretable": True,
                             "stamp": f"PREDICATE PASS RATE BELOW {PREDICATE_AGREEMENT_MIN:.2f} ({chosen['predicatePassRate']:.2f}) AT THE CHOSEN THRESHOLD"}
        else:
            best = max(rows, key=lambda r: (r["combined"]["recall"], -r["t"]))
            out["chosen"] = {"t": best["t"], "case": 3, "rule": "no t reached recall 0.90: the t at maximum combined recall (the smallest such t)", "interpretable": False,
                             "achievedRecall": best["combined"]["recall"],
                             "stamp": f"RECALL BELOW THRESHOLD ({best['combined']['recall']:.2f}) — NOT INTERPRETABLE"}
    write_json(REPORTS / f"sweep-{pop}.json", out)
    print(json.dumps(out.get("chosen"), indent=1))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--pop", default="primary")
    main(ap.parse_args().pop)
