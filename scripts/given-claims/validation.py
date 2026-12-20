"""Part A's validation pairs, all computed (no labels):

  abstract-aec   P14's abstract-to-body statement pairs in AEC documents
                 (scripts/salience-validate.mjs --pairs, research data/claimunit,
                 run claimunit-C2), matched to run gc-A0's claims by exact text
  abstract-peer  the same in the 150 peer papers (a separate labelled set)
  press          the 7 firm announcements against their reports: P14's aligner
                 (character 3-gram TF-IDF cosine over both claim sets, mutual
                 best, at least 0.35, margin 0.05), announcement statement to
                 report statement
  neardup        the pipeline check: report pairs sharing at least 80% of their
                 claim-set sentences (Jaccard on sentence hashes, distinct
                 texts), each shared sentence stated once in each; its claim in
                 one report against its claim in the other

A pair tests clustering only when both statements sit in claims sorted `claim`
and in two different claims; a pair inside one claim is joined by identity
already and is counted apart, never as a hit.

    python3 scripts/given-claims/validation.py
"""

from __future__ import annotations

import itertools
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, F, RESEARCH, read_tag, ledger_hashes, write_json, jsonl  # noqa: E402
from embed_texts import sentences  # noqa: E402

ALIGN = {"minCos": 0.35, "margin": 0.05, "gram": 3}      # P14's aligner, unchanged
NEARDUP_JACCARD = 0.8


def units_by_doc(tag):
    """doc id -> unit index -> (sort, canonical hash 16)."""
    return {d["id"]: {u[0]: (u[F["sort"]], u[F["canonicalHash"]]) for u in d["u"]} for d in read_tag("union", tag)}


def pair_row(popA, docA, ua, popB, docB, ub, U):
    sa, ha = U[popA][docA][ua]
    sb, hb = U[popB][docB][ub]
    return {"a": [popA, docA, ua, ha], "b": [popB, docB, ub, hb], "sorts": [sa, sb]}


def classify(rows):
    kept, why = [], Counter()
    for r in rows:
        if r["sorts"] != ["claim", "claim"]:
            why["not both sorted claim"] += 1
        elif r["a"][:3] == r["b"][:3]:
            why["same claim (joined by identity)"] += 1
        else:
            kept.append(r)
    return kept, why


def abstract_pairs(src_tag, tag, pop, U):
    S = sentences(tag)
    rows, why = [], Counter()
    for f in sorted((RESEARCH / "data" / "claimunit").glob(f"abstract-pairs-{src_tag}.shard-*.jsonl")):
        for d in jsonl(f):
            if d["id"] not in S:
                why["document not in run"] += len(d["pairs"])
                continue
            by_text = defaultdict(list)
            for k, (ci, sort, text) in S[d["id"]].items():
                by_text[text].append(ci)
            for _, a, b, _cos in d["pairs"]:
                ca, cb = by_text.get(a), by_text.get(b)
                if not ca or not cb or len(ca) > 1 or len(cb) > 1:
                    why["statement not found once in the claim set"] += 1
                    continue
                rows.append(pair_row(pop, d["id"], ca[0], pop, d["id"], cb[0], U))
    kept, why2 = classify(rows)
    return kept, why + why2, len(rows)


# P14's aligner (scripts/salience-validate.mjs), the same formula.
def _norm(t):
    return " " + re.sub(r"[^a-z0-9]+", " ", str(t).lower()).strip() + " "


def _vectors(texts):
    grams = []
    for t in texts:
        s = _norm(t)
        m = Counter(s[i:i + ALIGN["gram"]] for i in range(len(s) - ALIGN["gram"] + 1))
        grams.append(m)
    df = Counter(g for m in grams for g in m)
    N = len(texts)
    out = []
    for m in grams:
        v = {g: (1 + math.log(tf)) * math.log((1 + N) / (1 + df[g])) for g, tf in m.items()}
        norm = math.sqrt(sum(w * w for w in v.values())) or 1.0
        out.append({g: w / norm for g, w in v.items()})
    return out


def _cos(a, b):
    x, y = (a, b) if len(a) <= len(b) else (b, a)
    return sum(w * y.get(g, 0.0) for g, w in x.items())


def align(A, B):
    vec = _vectors([t for _, t in A] + [t for _, t in B])
    va, vb = vec[:len(A)], vec[len(A):]
    sim = [[_cos(x, y) for y in vb] for x in va]
    pairs = []
    for i in range(len(A)):
        best = second = -1.0
        bj = -1
        for j, c in enumerate(sim[i]):
            if c > best:
                second, best, bj = best, c, j
            elif c > second:
                second = c
        if bj < 0 or best < ALIGN["minCos"] or best - max(second, 0) < ALIGN["margin"]:
            continue
        ai = max(range(len(A)), key=lambda i2: (sim[i2][bj], -i2))
        if ai != i:
            continue
        pairs.append((A[i][0], B[bj][0], round(best, 4)))
    return pairs


def press_pairs(U):
    P = sentences("gc-A0-press")
    L = sentences("gc-A0")
    rows, per = [], {}
    for pid, ps in sorted(P.items()):
        rid = pid.split(":", 1)[1]
        rs = L[rid]
        A = [(ci, t) for _, (ci, s, t) in sorted(ps.items())]
        B = [(ci, t) for _, (ci, s, t) in sorted(rs.items())]
        got = align(A, B)
        per[pid] = len(got)
        for ca, cb, _ in got:
            rows.append(pair_row("press", pid, ca, "ledger", rid, cb, U))
    kept, why = classify(rows)
    return kept, why, len(rows), per


def neardup_pairs(U):
    led = ledger_hashes()
    docs = {}
    for d in read_tag("sentences", "gc-A0"):
        if d.get("status") != "ok" or d.get("textSha") not in led:
            continue
        hs = [r[0] for r in d["s"]]
        cl = d.get("claim") or []
        cnt = Counter(h for h, c in zip(hs, cl) if c >= 0)
        docs[d["id"]] = (d["textSha"], {h: c for h, c in zip(hs, cl) if c >= 0 and cnt[h] == 1}, set(h for h, c in zip(hs, cl) if c >= 0))
    inv = defaultdict(list)
    for i, (_, _, hs) in docs.items():
        for h in hs:
            inv[h].append(i)
    shared = Counter()
    for h, ids in inv.items():
        if len(ids) > 40:
            continue
        for a, b in itertools.combinations(sorted(ids), 2):
            shared[(a, b)] += 1
    rows, docpairs = [], 0
    for (a, b), n in sorted(shared.items()):
        sa, onceA, allA = docs[a]
        sb, onceB, allB = docs[b]
        if sa == sb or n / len(allA | allB) < NEARDUP_JACCARD:
            continue
        docpairs += 1
        for h in sorted(set(onceA) & set(onceB)):
            rows.append(pair_row("ledger", a, onceA[h], "ledger", b, onceB[h], U))
    kept = [r for r in rows if r["sorts"] == ["claim", "claim"]]
    return kept, Counter({"not both sorted claim": len(rows) - len(kept)}), len(rows), docpairs


def main():
    U = {"ledger": units_by_doc("gc-A0"), "press": units_by_doc("gc-A0-press"), "peer": units_by_doc("gc-A0-peer")}
    out, summary = {}, {}
    kept, why, n = abstract_pairs("claimunit-C2", "gc-A0", "ledger", U)
    out["abstract-aec"] = kept
    summary["abstract-aec"] = {"pairsInSource": n + sum(v for k, v in why.items() if k.startswith(("document", "statement"))), "matched": n, "tested": len(kept), "excluded": dict(why)}
    kept, why, n = abstract_pairs("claimunit-C2-peer", "gc-A0-peer", "peer", U)
    out["abstract-peer"] = kept
    summary["abstract-peer"] = {"matched": n, "tested": len(kept), "excluded": dict(why)}
    kept, why, n, per = press_pairs(U)
    out["press"] = kept
    summary["press"] = {"announcements": len(per), "alignedPerAnnouncement": per, "aligned": n, "tested": len(kept), "excluded": dict(why)}
    kept, why, n, dp = neardup_pairs(U)
    out["neardup"] = kept
    summary["neardup"] = {"documentPairs": dp, "sharedSentences": n, "tested": len(kept), "excluded": dict(why),
                          "sameCanonicalText": sum(1 for r in kept if r["a"][3] == r["b"][3])}
    (DATA / "validation.json").write_text(json.dumps(out))
    write_json(DATA / "validation-summary.json", summary)
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main()
