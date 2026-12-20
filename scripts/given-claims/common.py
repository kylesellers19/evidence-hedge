"""Shared paths and loaders for the given-claims Phase 1 scripts (Parts A–F).

The claim text lives only in the research repo's gitignored data/givenclaims/
(exported by scripts/sentence-baseline.mjs --claimset); embeddings, parses and
clusters stay there too. Committed outputs (checks/reports/given-claims/) carry
numbers, claim ids and hashes only. Excerpts (the extractive labels) go to the
gitignored checks/data/given-claims/.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

APP = Path(__file__).resolve().parents[2]
RESEARCH = Path("/Users/betsylujan/Program_Devel/evidence-hedge-research")
DATA = RESEARCH / "data" / "givenclaims"
AUDIT = APP / "checks" / "data" / "audit"
PRIVATE = APP / "checks" / "data" / "given-claims"
REPORTS = APP / "checks" / "reports" / "given-claims"

TAG = "gc-A0"
SEED = 20261220
ENGINE = "f7298d9"          # pinned engine (A0's harness commit adds fields only)

UNION_FIELDS = ['unit', 'sort', 'statements', 'canonicalK', 'canonicalHash', 'rungRank', 'producer', 'types', 'citations', 'proximity', 'independent',
                'reachResolved', 'reachUnresolved', 'reachProximity', 'reachSpeaker', 'reachOwnStudy', 'reachKeyword', 'reachIndependentResolved', 'reachIndependentProximity',
                'salienceRank', 'salienceScore', 'key', 'function', 'tierWeight', 'citesResolved', 'citesUnresolved', 'citesOwnSite']
F = {k: i for i, k in enumerate(UNION_FIELDS)}


def sha(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def jsonl(path: Path):
    for line in path.read_text(encoding="utf-8").split("\n"):   # not splitlines: U+2028 sits inside strings
        if line.strip():
            yield json.loads(line)


def read_tag(prefix: str, tag: str, root: Path = AUDIT):
    rows = []
    for f in sorted(root.glob(f"{prefix}-{tag}.shard-*.jsonl")):
        rows.extend(jsonl(f))
    return rows


def ledger_hashes() -> set[str]:
    """The live List's 1,809 text hashes (read Dec. 19, 2026); 1,813 ledger rows carry them."""
    return set(json.loads((AUDIT / "list-report-types-20261219.json").read_text())["types"])


def report_types() -> dict:
    return json.loads((AUDIT / "list-report-types-20261219.json").read_text())["types"]


def ledger_rows() -> dict:
    """The 90fa8b3 audit ledger by id (publisher class, dates, firm)."""
    rows = {}
    for tag in ("prop-base-90fa8b3", "run15w-90fa8b3"):
        for d in read_tag("ledger", tag):
            rows[d["id"]] = d
    return rows


def write_json(path: Path, obj) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
