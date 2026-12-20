"""Part A diagnostics (no choice reads them): why recall stops where it does.

  · pairwise ceiling: each validation pair's own cosine distance under SPICED;
    at threshold t no clustering can join more pairs than those whose two
    texts are within t of each other (average linkage can, in principle, join
    a pair through its clusters, so this is a guide, not a bound)
  · candidate saturation: the share of points whose 40th nearest neighbour is
    within t, where the candidate graph may have cut a real candidate
  · press, the second reading: of the 7 announcements, how many have at least
    half their pairs in one cluster at the chosen threshold
  · abstract-peer: the peer papers' pairs, pairwise only (the peer population
    was not clustered; see the session log)

    envs/spiced/.venv/bin/python scripts/given-claims/diagnose.py
"""

from __future__ import annotations

import json
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, REPORTS, SEED, write_json  # noqa: E402
from cluster import labels_at, population  # noqa: E402
from sweep import GRID, wilson  # noqa: E402


def main():
    order = json.loads((DATA / "embed-order.json").read_text())
    row16 = {}
    for i, h in enumerate(order):
        row16.setdefault(h[:16], i)
    emb = np.load(DATA / "emb.npy", mmap_mode="r")
    val = json.loads((DATA / "validation.json").read_text())
    out = {"grid": GRID, "pairwise": {}}
    for s in ("abstract-aec", "press", "abstract-peer"):
        d = []
        for r in val[s]:
            a, b = row16[r["a"][3]], row16[r["b"][3]]
            d.append(1.0 - float(np.dot(emb[a].astype(np.float64), emb[b].astype(np.float64))))
        d = np.array(d)
        out["pairwise"][s] = {"n": len(d), "quartiles": [round(float(x), 4) for x in np.quantile(d, [0, 0.25, 0.5, 0.75, 1])],
                              "withinT": {str(t): {"k": int((d <= t + 1e-12).sum()), "share": round(float((d <= t + 1e-12).mean()), 4), "ci": wilson(int((d <= t + 1e-12).sum()), len(d))} for t in GRID},
                              "beyondDmax": int((d > 0.5).sum())}
    sim = np.load(DATA / "knn-primary-sim.npy")
    kth = 1.0 - sim[:, -1].astype(np.float64)
    out["saturation"] = {str(t): round(float((kth <= t + 1e-12).mean()), 4) for t in GRID}
    # Press, per announcement, at the chosen threshold.
    sweep = json.loads((REPORTS / "sweep-primary.json").read_text())
    t = sweep["chosen"]["t"]
    hashes, rows, claims = population("primary")
    h16 = {}
    for i, h in enumerate(hashes):
        h16.setdefault(h[:16], i)
    lab = labels_at(np.load(DATA / f"link-primary-s{SEED}.npy"), len(hashes), t)
    per = defaultdict(lambda: [0, 0])
    for r in val["press"]:
        a, b = h16[r["a"][3]], h16[r["b"][3]]
        per[r["a"][1]][1] += 1
        per[r["a"][1]][0] += int(lab[a] == lab[b])
    held = sum(1 for k, n in per.values() if k * 2 >= n)
    out["pressByAnnouncement"] = {"t": t, "announcements": len(per), "atLeastHalfJoined": held, "ci": wilson(held, len(per)),
                                  "perAnnouncement": sorted([[k, n] for k, n in per.values()], key=lambda x: -x[1])}
    # Press and abstract pairs whose two claims share a canonical text are
    # verbatim copies (an announcement repeating the report's sentence): they
    # test the pipeline, as the near-duplicates do, not the threshold.
    merges = np.load(DATA / f"link-primary-s{SEED}.npy")
    out["verbatim"] = {}
    for s_ in ("abstract-aec", "press"):
        P = [(h16[r["a"][3]], h16[r["b"][3]], r["a"][3] == r["b"][3]) for r in val[s_]]
        rows_ = []
        for tt in GRID:
            L = labels_at(merges, len(hashes), tt)
            nv = [(a, b) for a, b, same in P if not same]
            k = sum(1 for a, b in nv if L[a] == L[b])
            rows_.append({"t": tt, "nonVerbatim": {"n": len(nv), "hits": k, "recall": round(k / len(nv), 4) if nv else None, "ci": wilson(k, len(nv))}})
        out["verbatim"][s_] = {"verbatimPairs": sum(1 for *_, same in P if same), "pairs": len(P), "byT": rows_}
    ab = {r["t"]: r["nonVerbatim"] for r in out["verbatim"]["abstract-aec"]["byT"]}
    pr = {r["t"]: r["nonVerbatim"] for r in out["verbatim"]["press"]["byT"]}
    out["combinedNonVerbatim"] = [{"t": tt, "n": ab[tt]["n"] + pr[tt]["n"], "hits": ab[tt]["hits"] + pr[tt]["hits"],
                                   "recall": round((ab[tt]["hits"] + pr[tt]["hits"]) / (ab[tt]["n"] + pr[tt]["n"]), 4),
                                   "ci": wilson(ab[tt]["hits"] + pr[tt]["hits"], ab[tt]["n"] + pr[tt]["n"])} for tt in GRID]
    write_json(REPORTS / "diagnostics.json", out)
    print(json.dumps({"pairwiseMedian": {s: v["quartiles"][2] for s, v in out["pairwise"].items()},
                      "pairwiseAt048": {s: v["withinT"]["0.48"]["share"] for s, v in out["pairwise"].items()},
                      "pairwiseAt050": {s: v["withinT"]["0.5"]["share"] for s, v in out["pairwise"].items()},
                      "saturation": out["saturation"], "press": out["pressByAnnouncement"]}, indent=1))


if __name__ == "__main__":
    main()
