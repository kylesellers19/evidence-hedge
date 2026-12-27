# "Whether the work was checked": a ninth item under "What it says about its own work"

Dec. 26, 2026, branch `outside-check`. Kyle asked for it after a review of six Data & Society fellows' work; this item follows Jeanna Matthews's team, who tested New York City's DNA software from outside.

## What it reads

A sentence in which the document says its own work (the report, its data, its analysis, or the journal it appears in) was reviewed, verified, audited or assured by someone, or says that it was not. "Not independently verified" is an answer to the question, so it counts as found, and the quote says which. The item never says who is right, never says the check was a good one, and is never added to the other eight.

Not read as an answer: a check of something else (a building, a product, a design, a cited study), a review of literature, an ethics board's approval, a page header such as "FOR PEER REVIEW", and advice that something should be checked.

## Pass marks, written before any cue

The cached firm reports (one text per PDF) are split in two by a hash of the PDF. Cues are written from the development half only. An early survey printed a few sentences from both halves before the split, so the held-out half is not wholly unseen.

| Test | Pass mark |
|---|---|
| Deletion: take out the sentences that matched, read again | the item goes in at least 95% of documents that had it |
| Padding: add the document's own sentences that match nothing, up to twice its length | the item changes in at most 2% of documents |
| Right: of held-out documents where the item is found, the quoted sentence is about a check of this document's own work | at least 85% |
| Found: of held-out documents that a wide search shows do say it, the item is found | at least 70% |

The item ships only if all four are met. If one is missed, the result is recorded here and the item stays out. The sentences are labeled by Claude, the same session that wrote the cues, not by a person; that is a limit on the last two rows.

## Result: not shipped

Cues were frozen at `1171d96` (tag `outside-check-tested`), then the held-out half (1,019 reports) was read once.

| Test | Pass mark | Held-out half | Met |
|---|---|---|---|
| Deletion | 95% | 40 of 40 gone | yes |
| Padding | at most 2% change | 0 of 1,019 (development half: 1 of 995) | yes |
| Right | 85% | 33 of 40 (83%), or 34 (85%) if "a journal article on this study is under review" counts | no, or exactly at the mark |
| Found | 70% | about 33 of 46 (72%), or 33 of 48 (69%) with two borderline misses counted | too close to say |

"Found" is an upper figure: the wide search is itself a word list, and only the first few sentences per report were read.

What decides it is where the right answers come from. Twelve of the 40 are one journal, the Perkins and Will Research Journal, which prints the same line in every volume. Without it the quoted sentence is right in 21 or 22 of 28 (75% to 79%), well under the mark.

- **Wrong quotes:** an analysis "verified by" another analysis, a peer-reviewed paper the report compares itself with, a review of a piling design, a drawing's "Checked By" box, a repository's standard notice, and a sentence about how research is published in general.
- **Missed:** "have not been peer-reviewed by Arup, and therefore … have not been independently verified"; a "Technical Review Committee"; "External Validation Group" and "Contributors & Reviewers" in credits; five papers whose repository cover says only "Peer reviewed".
- **It follows length:** 79 of the 83 reports where it was found, in both halves, are in the longer half of their group.
- **It is rare:** 83 of 2,014 reports (4%) were read as saying it. The eight items are found in 24% to 63%.

Both halves have now been read, so cues changed in light of this result cannot be tested on these reports. A second attempt needs reports nobody has looked at. At one report in 25, about 1,000 new ones would give 40 to judge.
