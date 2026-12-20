"""Part A, step 2: cross-document claim clustering.

Points are distinct canonical claim texts (claims sorted `claim`) in one
population: `primary` = the 1,813 ledger rows plus the 7 announcements (they
hold the press validation pairs and add 204 texts to 334,267); `peer` = the
ledger plus the 150 peer papers (only for the separate peer validation set).

Agglomerative clustering, average linkage on cosine distance, computed
exactly: for unit vectors the mean cosine distance between clusters A and B is
1 - (S_A . S_B) / (n_A n_B), with S the sum of the members' vectors, so a
merged cluster's linkage to any other is exact over every member pair, not an
approximation over sampled edges. Candidates come from each point's K_NEIGHBORS
nearest neighbours (brute force, every pair scored) within D_MAX; two clusters
are compared only when some candidate edge joins them, so a pair of points
that are each other's 41st-or-later neighbour can only meet through their
clusters. Merging stops when no candidate pair is within D_MAX. Average linkage
is monotone, so the clusters at any threshold t <= D_MAX are the merges at or
below t, applied in order. Ties break on a point order fixed by the seed.

    envs/spiced/.venv/bin/python scripts/given-claims/cluster.py knn --pop primary
    envs/spiced/.venv/bin/python scripts/given-claims/cluster.py link --pop primary [--seed S] [--boot B] [--dmax 0.5]
"""

from __future__ import annotations

import argparse
import hashlib
import heapq
import json
import sys
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, SEED  # noqa: E402

K_NEIGHBORS = 40      # candidate edges per point (a search bound, not a threshold)
D_MAX = 0.50          # the sweep's top (CLUSTER_DISTANCE grid 0.10 to 0.50)
BLOCK = 1024
ROUND = 6


def population(pop: str):
    """Points (embedding rows, in hash order) and each claim's point."""
    order = json.loads((DATA / "embed-order.json").read_text())
    pops = json.loads((DATA / "populations.json").read_text())
    names = ["ledger", "press"] if pop == "primary" else ["ledger", "peer"]
    claims = [(p, *row) for p in names for row in pops[p]]          # (pop, doc, unit, hash)
    row_of = {h: i for i, h in enumerate(order)}
    hashes = sorted({c[3] for c in claims})
    rows = np.array([row_of[h] for h in hashes], dtype=np.int64)
    return hashes, rows, claims


def knn(pop: str):
    hashes, rows, _ = population(pop)
    emb = np.load(DATA / "emb.npy", mmap_mode="r")
    X = np.ascontiguousarray(emb[rows], dtype=np.float32)
    n = len(hashes)
    nbr = np.full((n, K_NEIGHBORS), -1, dtype=np.int32)
    sim = np.zeros((n, K_NEIGHBORS), dtype=np.float32)
    t0 = time.time()
    for s in range(0, n, BLOCK):
        e = min(n, s + BLOCK)
        S = X[s:e] @ X.T
        S = np.round(S, ROUND)
        S[np.arange(e - s), np.arange(s, e)] = -np.inf
        part = np.argpartition(-S, K_NEIGHBORS, axis=1)[:, :K_NEIGHBORS]
        vals = np.take_along_axis(S, part, axis=1)
        # Sort by similarity, then by index, so ties are fixed.
        o = np.lexsort((part, -vals), axis=1)
        nbr[s:e] = np.take_along_axis(part, o, axis=1)
        sim[s:e] = np.take_along_axis(vals, o, axis=1)
        if (s // BLOCK) % 50 == 0:
            print(f"knn {e}/{n} {time.time() - t0:.0f}s", flush=True)
    np.save(DATA / f"knn-{pop}-idx.npy", nbr)
    np.save(DATA / f"knn-{pop}-sim.npy", sim)
    within = (1 - sim) <= D_MAX
    meta = {"pop": pop, "points": n, "k": K_NEIGHBORS, "dmax": D_MAX, "seconds": round(time.time() - t0),
            "pointsWithAnyCandidate": int(within.any(axis=1).sum()),
            "pointsSaturated": int(within.all(axis=1).sum()),
            "edgesWithinDmax": int(within.sum()),
            "hashesSha256": hashlib.sha256("\n".join(hashes).encode()).hexdigest(),
            "idxSha256": hashlib.sha256(nbr.tobytes()).hexdigest()}
    (DATA / f"knn-{pop}-meta.json").write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta, indent=1))


def link(pop: str, seed: int = SEED, boot: int | None = None, dmax: float = D_MAX, tag: str | None = None):
    """Exact average linkage over the candidate graph; writes the merge list."""
    hashes, rows, claims = population(pop)
    n = len(hashes)
    emb = np.load(DATA / "emb.npy", mmap_mode="r")
    X = np.ascontiguousarray(emb[rows], dtype=np.float32)
    nbr = np.load(DATA / f"knn-{pop}-idx.npy")
    sim = np.load(DATA / f"knn-{pop}-sim.npy")
    rng = np.random.default_rng([seed, boot if boot is not None else 0])
    active = np.ones(n, dtype=bool)
    if boot is not None:
        # A bootstrap resample of the documents (with replacement; a document
        # drawn twice counts once). A point is present when any of its claims'
        # documents is drawn.
        docs = sorted({(c[0], c[1]) for c in claims})
        drawn = set(map(tuple, np.array(docs, dtype=object)[rng.integers(0, len(docs), len(docs))].tolist()))
        hix = {h: i for i, h in enumerate(hashes)}
        active[:] = False
        for c in claims:
            if (c[0], c[1]) in drawn:
                active[hix[c[3]]] = True
    tie = rng.permutation(n) if (seed != SEED or boot is not None) else np.arange(n)
    t0 = time.time()
    merges = average_linkage(X, nbr, sim, active, tie, dmax, copy=False)
    m = np.array(merges, dtype=np.float64).reshape(-1, 4)
    name = tag or f"link-{pop}-s{seed}" + (f"-b{boot}" if boot is not None else "")
    np.save(DATA / f"{name}.npy", m)
    np.save(DATA / f"{name}-active.npy", active)
    inv = int(np.sum(np.diff(m[:, 3]) < -1e-9)) if len(m) > 1 else 0
    meta = {"pop": pop, "seed": seed, "boot": boot, "dmax": dmax, "points": int(active.sum()), "merges": len(merges),
            "inversions": inv, "seconds": round(time.time() - t0), "mergesSha256": hashlib.sha256(m.tobytes()).hexdigest()}
    (DATA / f"{name}-meta.json").write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta, indent=1))


def average_linkage(X, nbr, sim, active, tie, dmax, log=True, copy=True):
    """Exact average linkage (cosine, unit vectors) over the candidate graph."""
    n = len(X)
    size, slot, nb = {}, {}, {}
    S = np.array(X, dtype=np.float32, copy=True) if copy else X   # rows become cluster sums
    for i in range(n):
        if active[i]:
            size[i] = 1
            slot[i] = i
            nb[i] = set()
    for i in range(n):
        if not active[i]:
            continue
        for j, s in zip(nbr[i], sim[i]):
            j = int(j)
            if j < 0 or round(1.0 - float(s), ROUND) > dmax or not active[j]:
                continue
            nb[i].add(j)
            nb[j].add(i)
    heap = []
    for i in nb:
        for j in nb[i]:
            if i < j:
                d = round(1.0 - float(np.dot(S[i].astype(np.float64), S[j].astype(np.float64))), 9)
                if d <= dmax:
                    heap.append((d, int(min(tie[i], tie[j])), int(max(tie[i], tie[j])), i, j))
    heapq.heapify(heap)
    alive = set(nb)
    tie_of = {i: int(tie[i]) for i in alive}
    merges = []
    nxt = n
    t0 = time.time()
    while heap:
        d, _, _, a, b = heapq.heappop(heap)
        if a not in alive or b not in alive:
            continue
        c = nxt
        nxt += 1
        alive.discard(a)
        alive.discard(b)
        sa, sb = slot.pop(a), slot.pop(b)
        S[sa] += S[sb]
        slot[c] = sa
        size[c] = size.pop(a) + size.pop(b)
        tie_of[c] = min(tie_of[a], tie_of[b])
        cand = (nb.pop(a) | nb.pop(b)) - {a, b}
        merges.append((a, b, c, d))
        keep = set()
        if cand:
            cl = sorted(cand)
            M = S[[slot[x] for x in cl]].astype(np.float64)
            sc = S[sa].astype(np.float64)
            nn = np.array([size[x] for x in cl], dtype=np.float64)
            dist = np.round(1.0 - (M @ sc) / (nn * size[c]), 9)
            for x, dx in zip(cl, dist.tolist()):
                s_x = nb[x]
                s_x.discard(a)
                s_x.discard(b)
                if dx <= dmax:
                    s_x.add(c)
                    keep.add(x)
                    heapq.heappush(heap, (dx, min(tie_of[c], tie_of[x]), max(tie_of[c], tie_of[x]), c, x))
        nb[c] = keep
        alive.add(c)
        if log and len(merges) % 50000 == 0:
            print(f"link {len(merges)} merges d={d:.4f} heap={len(heap)} {time.time() - t0:.0f}s", flush=True)
    return merges


def labels_at(merges: np.ndarray, n: int, t: float) -> np.ndarray:
    """Each point's cluster at threshold t: the merges at or below t, in order."""
    parent = np.arange(n + len(merges), dtype=np.int64)

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for a, b, c, d in merges:
        if d > t + 1e-12:
            break
        parent[int(a)] = int(c)
        parent[int(b)] = int(c)
    return np.array([find(i) for i in range(n)], dtype=np.int64)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["knn", "link"])
    ap.add_argument("--pop", default="primary")
    ap.add_argument("--seed", type=int, default=SEED)
    ap.add_argument("--boot", type=int)
    ap.add_argument("--dmax", type=float, default=D_MAX)
    ap.add_argument("--tag")
    a = ap.parse_args()
    if a.cmd == "knn":
        knn(a.pop)
    else:
        link(a.pop, a.seed, a.boot, a.dmax, a.tag)
