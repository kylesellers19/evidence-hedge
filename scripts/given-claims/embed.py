"""Part A, step 1: embed every claim's canonical sentence with SPICED.

Populations (all at the pinned engine, run gc-A0):
  ledger  the 1,813 audit rows whose text is on The List (union-gc-A0)
  press   the 7 firm announcements (union-gc-A0-press), validation only
  peer    the 150 peer-reviewed papers (union-gc-A0-peer), a separate labelled set

Only claims sorted `claim` are embedded (prescriptive claims are out of Phase 1;
see the session log). Each distinct canonical text is embedded once, keyed by
its SHA-256; texts are ordered by that hash and split by position into shards,
each encoded in fixed batches of 32 on one CPU thread with deterministic
algorithms, so a replay with the same shard count gives the same bytes.
Vectors are L2-normalized (cosine = dot product) and stored float32.

    envs/spiced/.venv/bin/python scripts/given-claims/embed.py --plan
    envs/spiced/.venv/bin/python scripts/given-claims/embed.py --shard 3/8
    envs/spiced/.venv/bin/python scripts/given-claims/embed.py --merge
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time

import numpy as np

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from common import DATA, F, RESEARCH, read_tag, ledger_hashes, sha, jsonl  # noqa: E402

sys.path.insert(0, str(RESEARCH))
BATCH = 32


def populations():
    """Each population's claims: (doc id, unit index, canonical hash) and the text by hash."""
    texts = {}
    pops = {}
    led = ledger_hashes()
    for pop, tag, keep in (("ledger", "gc-A0", lambda d: d["textSha"] in led), ("press", "gc-A0-press", lambda d: True), ("peer", "gc-A0-peer", lambda d: True)):
        sent = {}
        for f in sorted(DATA.glob(f"claimset-{tag}.shard-*.jsonl")):
            for d in jsonl(f):
                sent[d["id"]] = {r[1]: r[4] for r in d["s"]}        # k -> text
        rows = []
        for d in read_tag("union", tag):
            if not keep(d):
                continue
            ks = sent[d["id"]]
            for u in d["u"]:
                if u[F["sort"]] != "claim":
                    continue
                text = ks[u[F["canonicalK"]]]
                h = sha(text)
                if h[:16] != u[F["canonicalHash"]]:
                    raise SystemExit(f"hash mismatch {d['id']} unit {u[0]}")
                texts[h] = text
                rows.append((d["id"], u[0], h))
        pops[pop] = rows
    return pops, texts


def plan():
    pops, texts = populations()
    order = sorted(texts)
    (DATA / "embed-order.json").write_text(json.dumps(order))
    summary = {p: {"claims": len(r), "documents": len({x[0] for x in r}), "distinctTexts": len({x[2] for x in r})} for p, r in pops.items()}
    summary["distinctTextsAll"] = len(order)
    (DATA / "populations.json").write_text(json.dumps({p: r for p, r in pops.items()}))
    print(json.dumps(summary, indent=1))


def shard(k: int, n: int):
    from propagation.spiced import IMS
    order = json.loads((DATA / "embed-order.json").read_text())
    _, texts = populations()
    mine = [h for i, h in enumerate(order) if i % n == k - 1]
    ims = IMS()
    t0 = time.time()
    emb = ims.model.encode([texts[h] for h in mine], batch_size=BATCH, show_progress_bar=False, convert_to_numpy=True)
    emb = emb / np.linalg.norm(emb, axis=1, keepdims=True).clip(min=1e-12)
    np.save(DATA / f"emb-{k}of{n}.npy", emb.astype(np.float32))
    print(f"shard {k}/{n}: {len(mine)} texts in {time.time() - t0:.0f}s")


def merge(n: int):
    from propagation.spiced import REVISION, file_hashes, model_path, _env
    order = json.loads((DATA / "embed-order.json").read_text())
    parts = [np.load(DATA / f"emb-{k}of{n}.npy") for k in range(1, n + 1)]
    dim = parts[0].shape[1]
    out = np.zeros((len(order), dim), dtype=np.float32)
    for k in range(1, n + 1):
        idx = [i for i in range(len(order)) if i % n == k - 1]
        out[idx] = parts[k - 1]
    np.save(DATA / "emb.npy", out)
    hashes = file_hashes(model_path())
    model_hash = hashlib.sha256(json.dumps(hashes, sort_keys=True).encode()).hexdigest()
    meta = {"model": "copenlu/spiced", "revision": REVISION, "modelContentSha256": model_hash, "modelFiles": len(hashes),
            "env": _env(), "texts": len(order), "dim": dim, "shards": n, "batch": BATCH,
            "orderSha256": hashlib.sha256("\n".join(order).encode()).hexdigest(),
            "embSha256": hashlib.sha256(out.tobytes()).hexdigest()}
    (DATA / "emb-meta.json").write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta, indent=1))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", action="store_true")
    ap.add_argument("--shard")
    ap.add_argument("--merge", type=int)
    a = ap.parse_args()
    if a.plan:
        plan()
    elif a.shard:
        shard(*(int(x) for x in a.shard.split("/")))
    elif a.merge:
        merge(a.merge)
