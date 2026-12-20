"""The claim text by its SHA-256, from the exported claim sets (no model needed)."""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA, sha, jsonl  # noqa: E402


def texts_by_hash(tags=("gc-A0", "gc-A0-press", "gc-A0-peer")) -> dict:
    out = {}
    for tag in tags:
        for f in sorted(DATA.glob(f"claimset-{tag}.shard-*.jsonl")):
            for d in jsonl(f):
                for r in d["s"]:
                    out[sha(r[4])] = r[4]
    return out


def sentences(tag: str) -> dict:
    """Per document id: k -> (claim index, sort, text) for every claim-set statement."""
    out = {}
    for f in sorted(DATA.glob(f"claimset-{tag}.shard-*.jsonl")):
        for d in jsonl(f):
            out[d["id"]] = {r[1]: (r[2], r[3], r[4]) for r in d["s"]}
    return out
