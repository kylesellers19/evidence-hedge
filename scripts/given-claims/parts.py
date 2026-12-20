"""Parts B, C, D and F: prevalence, citation rate, the map, the restricted comparison.

Reads the clusters at the chosen CLUSTER_DISTANCE (sweep-primary.json), the
purity and stability of each (stability.py), the claims' evidence unions
(union-gc-A0) and the 90fa8b3 ledger's strata. Ledger claims only: the
announcements helped form clusters and test recall; they count in nothing here.

Writes checks/reports/given-claims/parts-bcdf.json (numbers and cluster ids, no
text), map-resolved.svg and map-proximity.svg (points only), and the labels
(the medoid claim's own words, capped) to gitignored checks/data/given-claims/.

    envs/spiced/.venv/bin/python scripts/given-claims/parts.py
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, F, PRIVATE, REPORTS, SEED, read_tag, ledger_hashes, ledger_rows, report_types, write_json  # noqa: E402
from cluster import labels_at  # noqa: E402
from sweep import MIN_CLUSTER_SIZE, PREDICATE_AGREEMENT_MIN, context, wilson  # noqa: E402
from stability import STABILITY_MIN  # noqa: E402
from embed_texts import texts_by_hash  # noqa: E402

DATED_SHARE_MIN = 0.50     # PROVISIONAL — not ratified
MIN_STRATUM_N = 10         # documents per side, Part F. PROVISIONAL — not ratified
NOT_A_RATE_N = 11          # a rate over eleven documents or fewer is not reported as a rate
HOST_MIN, HOST_SHARE = 3, 0.8   # publisher resolution: at least 3 classified rows, 80% one class
LABEL_WORDS, SOURCE_WORDS = 12, 25
FV, NP = "firm-vendor", "nonprofit-research"
REGION_NOTE = "Regions are positions on the two axes, split at each axis's median across clusters. The high-prevalence, low-citation region is not named: it reads two ways (a claim repeated and not defended, or a claim that needs no defence in this genre), and the restricted comparison in Part F cannot separate them."


def host(url):
    try:
        h = urlparse(url or "").netloc.lower()
    except ValueError:
        return ""
    return h[4:] if h.startswith("www.") else h


def resolve_publishers(rows: dict, ids: list[str]):
    """Unknown publisher rows, resolved from the collection manifests' firm and the source domain."""
    known = [rows[i] for i in ids if rows[i].get("provenance") not in (None, "unknown")]
    by_host, by_firm = defaultdict(Counter), defaultdict(Counter)
    for r in known:
        by_host[host(r.get("url"))][r["provenance"]] += 1
        by_firm[r.get("firm")][r["provenance"]] += 1

    def modal(c):
        if sum(c.values()) < HOST_MIN:
            return None
        k, v = c.most_common(1)[0]
        return k if v / sum(c.values()) >= HOST_SHARE else None
    out, how = {}, Counter()
    for i in ids:
        r = rows[i]
        p = r.get("provenance")
        if p not in (None, "unknown"):
            out[i] = p
            how["engine"] += 1
            continue
        h = modal(by_host.get(host(r.get("url")), Counter()))
        f = modal(by_firm.get(r.get("firm"), Counter()))
        if h:
            out[i] = h
            how[f"host:{h}"] += 1
        elif f:
            out[i] = f
            how[f"firm:{f}"] += 1
        else:
            out[i] = "unknown"
            how["still unknown"] += 1
    return out, dict(how)


def spearman(x, y):
    from scipy.stats import spearmanr
    n = len(x)
    if n < 4:
        return None
    rho = float(spearmanr(x, y).statistic)
    if math.isnan(rho):
        return {"n": n, "rho": None}
    z = math.atanh(max(min(rho, 0.999999), -0.999999))
    se = math.sqrt(1.06 / (n - 3))      # Fieller, Hartley & Pearson (1957)
    rng = np.random.default_rng(SEED)
    xs, ys = np.array(x), np.array(y)
    boots = []
    for _ in range(2000):
        idx = rng.integers(0, n, n)
        r = spearmanr(xs[idx], ys[idx]).statistic
        if not math.isnan(r):
            boots.append(r)
    return {"n": n, "rho": round(rho, 4), "ciFisher": [round(math.tanh(z - 1.959964 * se), 4), round(math.tanh(z + 1.959964 * se), 4)],
            "ciBootstrap": [round(float(np.quantile(boots, 0.025)), 4), round(float(np.quantile(boots, 0.975)), 4)] if boots else None}


def newcombe(k1, n1, k2, n2):
    """Newcombe's hybrid score interval for p2 - p1."""
    if not n1 or not n2:
        return None
    p1, p2 = k1 / n1, k2 / n2
    l1, u1 = wilson(k1, n1)
    l2, u2 = wilson(k2, n2)
    d = p2 - p1
    return [round(d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2), 4), round(d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2), 4)]


def rate(k, n):
    return {"k": k, "n": n, "rate": round(k / n, 4) if n > NOT_A_RATE_N else None, **({"note": "not a rate: eleven documents or fewer"} if 0 < n <= NOT_A_RATE_N else {})}


def svg_map(points, xlab, ylab, title, stamp):
    W, H, P = 640, 480, 60
    xs = [p[0] for p in points]
    xmax = max(xs) if xs else 1
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="sans-serif" font-size="12">',
           f'<rect width="{W}" height="{H}" fill="white"/>',
           f'<text x="{P}" y="24" font-size="14">{title}</text>']
    if stamp:
        out.append(f'<text x="{P}" y="42" fill="#b00" font-size="12">{stamp}</text>')
    out += [f'<line x1="{P}" y1="{H-P}" x2="{W-20}" y2="{H-P}" stroke="#333"/>', f'<line x1="{P}" y1="{H-P}" x2="{P}" y2="{P}" stroke="#333"/>',
            f'<text x="{(W)/2}" y="{H-18}" text-anchor="middle">{xlab}</text>',
            f'<text x="16" y="{H/2}" transform="rotate(-90 16 {H/2})" text-anchor="middle">{ylab}</text>']
    for i in range(6):
        v = xmax * i / 5
        x = P + (W - 20 - P) * i / 5
        out.append(f'<text x="{x}" y="{H-P+16}" text-anchor="middle" font-size="10">{v:.3f}</text>')
        y = H - P - (H - 2 * P) * i / 5
        out.append(f'<text x="{P-6}" y="{y+3}" text-anchor="end" font-size="10">{i/5:.1f}</text>')
    if points:
        mx, my = float(np.median(xs)), float(np.median([p[1] for p in points]))
        gx = P + (W - 20 - P) * mx / xmax
        gy = H - P - (H - 2 * P) * my
        out.append(f'<line x1="{gx}" y1="{P}" x2="{gx}" y2="{H-P}" stroke="#aaa" stroke-dasharray="4 3"/>')
        out.append(f'<line x1="{P}" y1="{gy}" x2="{W-20}" y2="{gy}" stroke="#aaa" stroke-dasharray="4 3"/>')
    for x, y in points:
        cx = P + (W - 20 - P) * x / xmax
        cy = H - P - (H - 2 * P) * y
        out.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="2.5" fill="#1f4e79" fill-opacity="0.45"/>')
    out.append("</svg>")
    return "\n".join(out)


def main():
    sweep = json.loads((REPORTS / "sweep-primary.json").read_text())
    chosen = sweep["chosen"]
    t = chosen["t"]
    stamp = chosen.get("stamp")
    hashes, hix, claims, heads, ledger_docs = context("primary")
    n = len(hashes)
    lab = labels_at(np.load(DATA / f"link-primary-s{SEED}.npy"), n, t)
    stab = json.loads((DATA / "stability-clusters.json").read_text())
    stab_summary = json.loads((REPORTS / "stability.json").read_text())

    # Ledger strata.
    led = ledger_hashes()
    rows = ledger_rows()
    types = report_types()
    U = {d["id"]: d for d in read_tag("union", "gc-A0") if d["textSha"] in led}
    ids = sorted(U)
    assert len(ids) == 1813, len(ids)
    pub, how = resolve_publishers(rows, ids)
    engine_pub = {i: rows[i].get("provenance") or "unknown" for i in ids}
    dtype = {i: types[U[i]["textSha"]] for i in ids}
    year = {}
    for i in ids:
        p = rows[i].get("published")
        if p and re.match(r"(19|20)\d\d", str(p)):
            year[i] = str(p)[:4]
    type_n = Counter(dtype.values())
    type_dated = Counter(dtype[i] for i in year)
    dated_share = {k: round(type_dated[k] / type_n[k], 4) for k in type_n}
    year_types = {k for k, s in dated_share.items() if s >= DATED_SHARE_MIN}
    year_ok = {i: y for i, y in year.items() if dtype[i] in year_types}
    N = len(ids)
    strata = {
        "class": {i: pub[i] for i in ids},
        "classEngine": engine_pub,
        "type": dtype,
        "year": year_ok,
    }
    stratum_n = {k: Counter(v.values()) for k, v in strata.items()}

    # Clusters: members are ledger claims.
    members = defaultdict(list)          # label -> [(doc, unit row)]
    point_members = defaultdict(list)
    for p, doc, unit, h in claims:
        if p != "ledger":
            continue
        c = int(lab[hix[h]])
        members[c].append((doc, U[doc]["u"][unit]))
        point_members[c].append(hix[h])
    clusters = []
    excluded = Counter()
    for c_str, s in stab.items():
        c = int(c_str)
        why = []
        if s["purity"] < PREDICATE_AGREEMENT_MIN:
            why.append("impure")
        if s["stability"] is None or s["stability"] < STABILITY_MIN:
            why.append("unstable")
        if why:
            excluded["+".join(why)] += 1
            continue
        clusters.append(c)
    emb = np.load(DATA / "emb.npy", mmap_mode="r")
    order = json.loads((DATA / "embed-order.json").read_text())
    row_of = {h: i for i, h in enumerate(order)}

    def cid(c):
        pts = sorted({hashes[i] for i in point_members[c]})
        return "k" + hashlib.sha256("\n".join(pts).encode()).hexdigest()[:12]

    def med(c):
        pts = sorted(set(point_members[c]))
        V = np.asarray(emb[[row_of[hashes[i]] for i in pts]], dtype=np.float64)
        s = V.sum(axis=0)
        return hashes[pts[int(np.argmax(V @ s))]]

    def spread(c, medoid_hash):
        """Within-cluster spread over the distinct texts: mean pairwise cosine
        distance (exact, from the vector sum) and the largest distance to the medoid."""
        pts = sorted(set(point_members[c]))
        V = np.asarray(emb[[row_of[hashes[i]] for i in pts]], dtype=np.float64)
        m = len(pts)
        s_ = V.sum(axis=0)
        mean_pair = 1.0 - (float(s_ @ s_) - float((V * V).sum())) / (m * (m - 1)) if m > 1 else 0.0
        mv = np.asarray(emb[row_of[medoid_hash]], dtype=np.float64)
        return {"meanPairwiseDistance": round(mean_pair, 4), "maxDistanceToMedoid": round(float((1.0 - V @ mv).max()), 4)}

    firm_of = {i: (rows[i].get("firm") or "?") for i in ids}

    def part_c(mem):
        nm = len(mem)
        get = lambda r, f: r[F[f]]
        cnt = lambda pred: sum(1 for _, r in mem if pred(r))
        other = lambda r, keep: sum(1 for f in ("reachResolved", "reachProximity", "reachOwnStudy", "reachUnresolved", "reachSpeaker", "reachKeyword") if f != keep and get(r, f) > 0) == 0
        res = {
            "members": nm,
            "resolved": {"reach": round(cnt(lambda r: get(r, "reachResolved") > 0) / nm, 4),
                         "reachIndependent": round(cnt(lambda r: get(r, "reachIndependentResolved") > 0) / nm, 4),
                         "medianCitations": float(np.median([get(r, "citesResolved") for _, r in mem])),
                         "singleCitationOnly": round(cnt(lambda r: get(r, "citesResolved") == 1 and get(r, "reachResolved") > 0 and other(r, "reachResolved")) / nm, 4)},
            "proximity": {"reach": round(cnt(lambda r: get(r, "reachProximity") > 0) / nm, 4),
                          "reachIndependent": round(cnt(lambda r: get(r, "reachIndependentProximity") > 0) / nm, 4),
                          "medianCitations": float(np.median([get(r, "proximity") for _, r in mem])),
                          "singleCitationOnly": round(cnt(lambda r: get(r, "proximity") == 1 and get(r, "reachProximity") > 0 and other(r, "reachProximity")) / nm, 4)},
            "ownStudy": {"reach": round(cnt(lambda r: get(r, "reachOwnStudy") > 0) / nm, 4)},
            "unresolvedMarker": {"reach": round(cnt(lambda r: get(r, "reachUnresolved") > 0) / nm, 4), "medianCitations": float(np.median([get(r, "citesUnresolved") for _, r in mem]))},
            "speaker": {"reach": round(cnt(lambda r: get(r, "reachSpeaker") > 0) / nm, 4)},
            "keywordOnly": {"reach": round(cnt(lambda r: get(r, "reachKeyword") > 0) / nm, 4)},
            "rungProducedBy": dict(sorted(Counter(("proximity" if r[F["producer"]].startswith("proximity:") else "own study" if r[F["producer"]].startswith("in-document:") else r[F["producer"]]) for _, r in mem).items())),
        }
        return res

    out_clusters = []
    texts = None
    for c in clusters:
        mem = members[c]
        docs = sorted({d for d, _ in mem})
        prev = {"overall": rate(len(docs), N)}
        for sk in ("class", "classEngine", "type", "year"):
            got = Counter(strata[sk][d] for d in docs if d in strata[sk])
            # strata with no documents in the cluster are left out; each stratum's n is in partB.strata
            prev[sk] = {v: {kk: vv for kk, vv in rate(got[v], stratum_n[sk][v]).items() if kk != "n"} for v in sorted(got)}
        pc = part_c(mem)
        # Part F: firm-or-vendor against nonprofit research (resolved classes).
        side = {FV: [x for x in mem if pub[x[0]] == FV], NP: [x for x in mem if pub[x[0]] == NP]}
        sdocs = {k: len({d for d, _ in v}) for k, v in side.items()}
        f = {"documents": sdocs, "members": {k: len(v) for k, v in side.items()}, "unknownDocuments": len({d for d, _ in mem if pub[d] == "unknown"})}
        if sdocs[FV] >= MIN_STRATUM_N and sdocs[NP] >= MIN_STRATUM_N:
            f["tested"] = True
            for cls, field in (("resolved", "reachResolved"), ("proximity", "reachProximity"), ("ownStudy", "reachOwnStudy")):
                k1 = sum(1 for _, r in side[FV] if r[F[field]] > 0)
                k2 = sum(1 for _, r in side[NP] if r[F[field]] > 0)
                n1, n2 = len(side[FV]), len(side[NP])
                f[cls] = {"firmVendor": [k1, n1], "nonprofit": [k2, n2], "difference": round(k2 / n2 - k1 / n1, 4), "ci": newcombe(k1, n1, k2, n2)}
        else:
            f["tested"] = False
            f["heldOut"] = f"fewer than {MIN_STRATUM_N} documents on a side"
        firms = Counter(firm_of[d] for d in docs)
        out_clusters.append({"id": cid(c), "texts": len(set(point_members[c])), "members": len(mem), "documents": len(docs),
                             "firms": len(firms), "topFirmShareOfDocuments": round(firms.most_common(1)[0][1] / len(docs), 4),
                             "purity": stab[str(c)]["purity"], "stability": stab[str(c)]["stability"],
                             "prevalence": prev, "citation": pc, "partF": f, "_label": c})

    # Part D: the map.
    def series(field):
        return [(cl["prevalence"]["overall"]["k"] / N, cl["citation"][field]["reach"]) for cl in out_clusters]
    d = {}
    for field in ("resolved", "proximity"):
        pts = series(field)
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        mx, my = (float(np.median(xs)), float(np.median(ys))) if pts else (None, None)
        reg = Counter(("prevalence-high" if x > mx else "prevalence-low") + "/" + ("citation-high" if y > my else "citation-low") for x, y in pts)
        indep = [cl["citation"][field]["reachIndependent"] for cl in out_clusters]
        d[field] = {"spearman": spearman(xs, ys), "spearmanIndependent": spearman(xs, indep), "medianPrevalence": mx, "medianCitation": my, "regions": dict(sorted(reg.items())),
                    "zeroCitationClusters": sum(1 for y in ys if y == 0),
                    **({"medianNote": "the median citation rate across clusters is 0, so citation-high means any member reaches a rung"} if my == 0 else {})}
        (REPORTS / f"map-{field}.svg").write_text(svg_map(pts, "prevalence (share of the 1,813 documents)", f"share of members reaching a rung ({field} links)",
                                                          f"Claim clusters: prevalence against citation rate, {field} links", stamp))
        # Within firm-or-vendor documents only (prevalence in that class, citation among its members).
        fvN = stratum_n["class"][FV]
        xs2, ys2 = [], []
        for cl in out_clusters:
            k = cl["prevalence"]["class"].get(FV, {"k": 0})["k"]
            mem_fv = [x for x in members[cl["_label"]] if pub[x[0]] == FV]
            if mem_fv:
                xs2.append(k / fvN)
                ys2.append(sum(1 for _, r in mem_fv if r[F["reachResolved" if field == "resolved" else "reachProximity"]] > 0) / len(mem_fv))
        d[field]["spearmanFirmVendorOnly"] = spearman(xs2, ys2)

    # Prevalence per publisher class: documents holding at least one claim in a kept cluster.
    in_kept = defaultdict(set)
    for cl in out_clusters:
        for dd in {x[0] for x in members[cl["_label"]]}:
            in_kept[dd].add(cl["id"])
    by_class = {}
    for cls_ in sorted(stratum_n["class"]):
        dl = [i for i in ids if pub[i] == cls_]
        k = sum(1 for i in dl if in_kept.get(i))
        by_class[cls_] = {**rate(k, len(dl)), "ci": wilson(k, len(dl)) if len(dl) > NOT_A_RATE_N else None,
                          "meanKeptClustersPerDocument": round(sum(len(in_kept.get(i, ())) for i in dl) / len(dl), 3) if dl else None}
    d["prevalenceByClass"] = by_class

    # Prediction 2: the most prevalent clusters, by publisher class.
    top = sorted(out_clusters, key=lambda cl: (-cl["documents"], cl["id"]))[:20]
    inc = Counter(pub[dd] for cl in top for dd in {x[0] for x in members[cl["_label"]]})
    base = Counter(pub.values())
    p2 = {"topN": len(top), "documentIncidences": dict(sorted(inc.items())), "firmVendorShare": round(inc[FV] / sum(inc.values()), 4) if inc else None,
          "corpusFirmVendorShare": round(base[FV] / N, 4),
          "topClustersFromOneFirm": sum(1 for cl in top if cl["firms"] == 1),
          "topClustersMostlyOneFirm": sum(1 for cl in top if cl["topFirmShareOfDocuments"] >= 0.8)}
    # Prevalence counted in firms rather than documents (a second reading of prevalence, secondary).
    rank_docs = {cl["id"]: r for r, cl in enumerate(sorted(out_clusters, key=lambda cl: (-cl["documents"], cl["id"])))}
    top_f = sorted(out_clusters, key=lambda cl: (-cl["firms"], -cl["documents"], cl["id"]))[:20]
    inc_f = Counter(pub[dd] for cl in top_f for dd in {x[0] for x in members[cl["_label"]]})
    p2["byFirmFrequency"] = {"topN": len(top_f), "documentIncidences": dict(sorted(inc_f.items())),
                             "firmVendorShare": round(inc_f[FV] / sum(inc_f.values()), 4) if inc_f else None,
                             "overlapWithDocumentTop20": sum(1 for cl in top_f if rank_docs[cl["id"]] < 20)}
    d["spearmanFirmFrequency"] = {field: spearman([cl["firms"] for cl in out_clusters], [cl["citation"][field]["reach"] for cl in out_clusters]) for field in ("resolved", "proximity")}

    # Part F summary.
    tested = [cl for cl in out_clusters if cl["partF"]["tested"]]
    comp_n = sum(1 for i in ids if pub[i] in (FV, NP, "unknown"))
    unk_share = round(sum(1 for i in ids if pub[i] == "unknown") / comp_n, 4)
    fsum = {"firmVendorDocuments": base[FV], "nonprofitDocuments": base[NP], "unknownDocuments": base["unknown"],
            "unknownShareOfComparisonSet": unk_share, "unknownPrinted": unk_share > 0.10,
            "resolution": dict(sorted(how.items())), "clustersTested": len(tested), "clustersHeldOut": len(out_clusters) - len(tested), "minStratumN": MIN_STRATUM_N,
            "underpowered": f"UNDERPOWERED: {base[NP]} nonprofit-research documents against {base[FV]} firm-or-vendor; {len(tested)} of {len(out_clusters)} clusters have {MIN_STRATUM_N} documents on each side. Differences below are descriptive, not evidence of a difference between the classes."}
    # Secondary reading: pooled over the kept clusters, one incidence per
    # (document, cluster), reaching if any of the document's members in the
    # cluster reaches. Incidences within a document are not independent, so the
    # interval is too narrow; descriptive only, and never pooled with the
    # per-cluster reading above.
    pooled = {}
    for field, fld in (("resolved", "reachResolved"), ("proximity", "reachProximity"), ("ownStudy", "reachOwnStudy"), ("resolvedIndependent", "reachIndependentResolved")):
        kk = {FV: [0, 0], NP: [0, 0]}
        for cl in out_clusters:
            per_doc = defaultdict(bool)
            for dd, r in members[cl["_label"]]:
                if pub[dd] in kk:
                    per_doc[dd] |= r[F[fld]] > 0
            for dd, hit in per_doc.items():
                kk[pub[dd]][1] += 1
                kk[pub[dd]][0] += int(hit)
        (k1, n1), (k2, n2) = kk[FV], kk[NP]
        pooled[field] = {"firmVendor": [k1, n1], "nonprofit": [k2, n2],
                         "firmVendorRate": round(k1 / n1, 4) if n1 else None, "nonprofitRate": round(k2 / n2, 4) if n2 else None,
                         "difference": round(k2 / n2 - k1 / n1, 4) if n1 and n2 else None, "ciTooNarrow": newcombe(k1, n1, k2, n2)}
    fsum["pooledSecondary"] = {"unit": "document-cluster incidence", "note": "secondary reading; incidences within one document are not independent, so the interval is narrower than it should be; descriptive only", **pooled}
    if tested:
        for field in ("resolved", "proximity", "ownStudy"):
            ranked = sorted(tested, key=lambda cl: (cl["partF"][field]["difference"], cl["id"]))
            fsum[f"extremes-{field}"] = {"nonprofitLowerMost": [{"id": cl["id"], **cl["partF"][field]} for cl in ranked[:5]],
                                         "nonprofitHigherMost": [{"id": cl["id"], **cl["partF"][field]} for cl in ranked[-5:][::-1]]}

    # Labels (private): the medoid's own words, capped.
    texts = texts_by_hash(("gc-A0",))
    first_doc = {}
    for p, doc, unit, h in sorted(claims):
        if p == "ledger":
            first_doc.setdefault(h, doc)
    spent = Counter()
    labels = {}
    for cl in sorted(out_clusters, key=lambda cl: (-cl["documents"], cl["id"])):
        h = med(cl["_label"])
        words = texts[h].split()
        src = first_doc[h]
        take = min(LABEL_WORDS, len(words), SOURCE_WORDS - spent[src])
        if take <= 0:
            labels[cl["id"]] = {"label": None, "note": "excerpt budget for this source spent", "medoidHash": h[:16]}
            continue
        spent[src] += take
        labels[cl["id"]] = {"label": " ".join(words[:take]) + (" …" if take < len(words) else ""), "medoidHash": h[:16], "source": src}
    members_out = {}
    for cl in out_clusters:
        cl["medoidHash"] = labels[cl["id"]]["medoidHash"]
        h = med(cl["_label"])
        cl["spread"] = spread(cl["_label"], h)
        members_out[cl["id"]] = {"texts": sorted({hashes[i][:16] for i in point_members[cl["_label"]]}),
                                 "members": sorted([dd, r[F["unit"]]] for dd, r in members[cl["_label"]])}
        del cl["_label"]
    write_json(PRIVATE / "labels.json", labels)
    write_json(PRIVATE / "members.json", members_out)

    report = {
        "stamp": stamp, "t": t, "chosen": chosen, "engine": "f7298d9 (union fields at 6d90758)", "ledgerTag": "gc-A0", "seed": SEED,
        "constants": {"MIN_CLUSTER_SIZE": MIN_CLUSTER_SIZE, "DATED_SHARE_MIN": DATED_SHARE_MIN, "MIN_STRATUM_N": MIN_STRATUM_N, "notARateAtOrBelow": NOT_A_RATE_N},
        "partA": {"clustersAtMinSize": stab_summary["clustersAtMinSize"], "excluded": dict(sorted(excluded.items())), "kept": len(out_clusters)},
        "partB": {"stamp": stamp, "documents": N, "strata": {k: dict(sorted(v.items())) for k, v in stratum_n.items()},
                  "yearView": {"datedShareByType": dated_share, "excludedTypes": {k: v for k, v in dated_share.items() if v < DATED_SHARE_MIN},
                               "datedDocuments": len(year), "datedDocumentsInYearView": len(year_ok), "dateSource": "source_unknown (every existing date; none added in Phase 1)"}},
        "partC": {"stamp": stamp, "readings": "every rate twice, resolved-linked and proximity-linked, never pooled; own-study links in their own column",
                  **{fld: {"clustersWithAnyReach": sum(1 for cl in out_clusters if cl["citation"][fld]["reach"] > 0),
                           "reachQuartiles": [round(float(x), 4) for x in np.quantile([cl["citation"][fld]["reach"] for cl in out_clusters], [0, 0.25, 0.5, 0.75, 1])] if out_clusters else None,
                           "memberWeightedReach": round(sum(cl["citation"][fld]["reach"] * cl["members"] for cl in out_clusters) / max(1, sum(cl["members"] for cl in out_clusters)), 4)}
                     for fld in ("resolved", "proximity", "ownStudy", "unresolvedMarker", "speaker", "keywordOnly")}},
        "partD": {"stamp": stamp, "primary": "resolved", "note": REGION_NOTE, **d, "prediction2": p2},
        "partF": {"stamp": stamp, **fsum},
        "clusters": sorted(out_clusters, key=lambda cl: (-cl["documents"], cl["id"])),
    }
    report["clustersNote"] = "per-cluster prevalence lists only the strata the cluster's documents fall in; each stratum's n is in partB.strata; a rate over eleven documents or fewer is null"
    clusters_ = report.pop("clusters")
    write_json(REPORTS / "parts-bcdf.json", report)
    (REPORTS / "clusters.json").write_text(json.dumps({"stamp": stamp, "t": t, "note": report["clustersNote"], "clusters": clusters_}, separators=(",", ":")) + "\n")
    print(json.dumps({k: report[k] for k in ("stamp", "t", "partA")}, indent=1))
    print(json.dumps(report["partD"], indent=1)[:3000])
    print(json.dumps({k: v for k, v in fsum.items() if not k.startswith("extremes")}, indent=1))


if __name__ == "__main__":
    main()
