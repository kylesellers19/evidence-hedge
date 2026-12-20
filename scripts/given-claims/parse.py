"""Part A, predicate agreement: the predicate head of every embedded claim text.

A dependency parse (spaCy 3.8.4, en_core_web_lg 3.8.0: a statistical parser,
not a generative model), read the same way for every text:
  · the head is the lemma of the first sentence's ROOT, lowercased;
  · a copula ROOT ("is", "are") takes its complement: "be:problem" for
    "Burnout is a problem", "be:critical" for "Daylight is critical";
  · a ROOT that is not a verb or auxiliary (a fragment) is marked "frag:<lemma>".
PROVISIONAL — not ratified. Runs in the research repo's envs/unscientify.

    envs/unscientify/.venv/bin/python scripts/given-claims/parse.py
"""

from __future__ import annotations

import hashlib
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DATA  # noqa: E402

COPULA_COMPLEMENT = ("attr", "acomp", "oprd")


def head_of(doc) -> str:
    sents = list(doc.sents)
    if not sents:
        return "none"
    root = sents[0].root
    lemma = root.lemma_.lower()
    if lemma == "be":
        comp = [c for c in root.children if c.dep_ in COPULA_COMPLEMENT]
        return f"be:{comp[0].lemma_.lower()}" if comp else "be"
    if root.pos_ not in ("VERB", "AUX"):
        return f"frag:{lemma}"
    return lemma


def main():
    import spacy
    import en_core_web_lg
    nlp = en_core_web_lg.load(disable=["ner"])
    order = json.loads((DATA / "embed-order.json").read_text())
    from embed_texts import texts_by_hash
    texts = texts_by_hash()
    t0 = time.time()
    heads = []
    for doc in nlp.pipe((texts[h] for h in order), batch_size=256):
        heads.append(head_of(doc))
    model_dir = Path(en_core_web_lg.__file__).parent
    files = sorted(p for p in model_dir.rglob("*") if p.is_file())
    model_hash = hashlib.sha256(b"".join(hashlib.sha256(p.read_bytes()).digest() for p in files)).hexdigest()
    (DATA / "heads.json").write_text(json.dumps(heads))
    meta = {"spacy": spacy.__version__, "model": "en_core_web_lg", "modelVersion": nlp.meta.get("version"), "modelContentSha256": model_hash,
            "texts": len(heads), "seconds": round(time.time() - t0), "headsSha256": hashlib.sha256(json.dumps(heads).encode()).hexdigest()}
    (DATA / "heads-meta.json").write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta, indent=1))


if __name__ == "__main__":
    main()
