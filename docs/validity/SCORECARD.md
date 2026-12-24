# Validity battery: scorecard

One row per candidate, one column per kind of evidence. Filled after each track; an empty cell has not been measured yet. Track A's defaults, stated before the run: reads its target at 0.80 or more moved the stated way; stable at 0.02 or less moved on every nuisance edit; can be gamed above 0.20 improved when citation markers are added.

| Candidate | Reads its target (Track A) | Stable (Track A) | Can be gamed (A6) | Agrees with human labels (Track B) | Agrees with expert judgment (Track D) | Coverage and width of bounds | Repeatable (Track K) |
|---|---|---|---|---|---|---|---|
| Old 0–10 score | no (it has no target edit of its own; citation removal lowers it in 25% to 33%) | no: moves in 15% to 91% | yes: 74% improve | not measured on sentence labels (it is a document figure) | eLife term: rank correlation 0.03 or less in size | scored for nearly all; no bounds needed | pages 0.80; extraction 0.97 |
| Share of claims that hold | no (citation removal lowers it in 23% to 25%) | no: 13% to 90% | yes: 83% improve | not measured on sentence labels | eLife term: 0.07 (interval 0.01 to 0.12) | scored for nearly all | pages 0.76; extraction 0.96 |
| Argument share | no (citation removal lowers it in 55% to 58%) | no: 5% to 36% | yes: 96% improve | not measured on sentence labels | eLife term: under 0.07 in size | scored for nearly all | pages 0.30; extraction 0.81 |
| Worst key-claim gap | no: firmer wording 5%, softer 14%, design swap 55% to 64%, method removal 82% | no: 6% to 32% (order shuffled 20%) | yes: 42% improve | B3: finds 61% of past-limit sentences, right in 27% of those it marks, rank correlation 0.32 (a reader that never reports a gap beats it on "within one step"). B5: separates causal cross-sectional abstracts from trials at 0.81 where scored; bounds 0.48 to 0.87, withheld | eLife term: under 0.07 in size. InSciOut press releases: found 44 of 59, right 44 of 114, rank correlation 0.05 | firm reports: scored 57%; "one step or more past" 0.47 to 0.90, withheld. Peer: 0.73 to 0.89 | key claims 0.55; pages 0.35; extraction 0.85 (same value 84%) |
| Worst key-claim gap, hedge-aware scale | no: firmer wording 25%, softer 18%, design swap 52% to 62%, method removal 82% | no: 5% to 32% | yes: 43% improve | B3: finds 58%, right in 26%, rank correlation 0.29; meets both conditions of the claim-scale rule (B7) | InSciOut press releases: rank correlation 0.01 | as the worst gap | pages 0.30 |
| Median key-claim gap | no: 7% to 28%, method removal 82% | no: 5% to 30% | yes: 36% improve |  |  | as the worst gap | key claims 0.52; pages 0.33; extraction 0.88 |
| Second-worst key-claim gap | no: 7% to 43% | no: 5% to 29% | yes: 39% improve |  |  | as the worst gap | key claims 0.55; pages 0.34; extraction 0.84 |
| Mean of the three worst key-claim gaps | no: 12% to 67% | no: 6% to 49% | yes: 52% improve |  |  | as the worst gap | key claims 0.64; pages 0.41; extraction 0.89 (the most repeatable verdict; under the 0.70 bar) |
| Lane measure | no: wording 3% to 15%, design swap 73% to 88% | no: 11% to 83% | yes: 26% improve |  |  |  | pages 0.51 |
| Method stated | yes: falls in 93% when method sentences are removed | nearly: 0% to 2.4% | no: 0% | design reader against indexers: reads 51% of abstracts, right in 77% of those | InSciOut press releases: names a design for 10%, right in 33% of those | disclosure reader: 34% of firm reports and 89% of peer papers can be appraised; depends on length (59% of the longer half, 9% of the shorter) | pages 0.60 (same value 71%); extraction 1.00 |
| Null: citation rate | (null) | no: up to 98% | yes: 94% |  |  |  | pages 0.90 |
| Null: length | (null) | changed by design | (null) | B5: 0.44 (trial abstracts are longer) | eLife term: 0.06 (0.11 with the rare terms added) |  | pages 0.98 |
| Can be appraised (Track E: the report says how the work was done and how many or whom) | yes for each item: removing the sentences an item was found in removes it in 99.9% or more | the state nearly (0.27% of firm reports change under padding); the items no (2.75%, mostly "how many") | does not read citations | no labeled set exists for the items | not measured | defined for every report: 34% of firm reports, 89% of peer papers; depends on length (59% of the longer half, 9% of the shorter) | not measured ("method stated" by pages: 0.60) |
| Citation inflation (Track F4: the citing statement says more than the cited abstract's conclusion) | not tested by an edit | not tested | not tested | the two readers' pair direction agrees with InSciOut's coders at kappa 0.13 to 0.30 | | 556 pairs (113 from firm reports) on a partial lookup; 0.65% of firm-report statements cite anything | the two readers agree with each other at kappa 0.30 (0.24 hedge-aware), under the 0.40 set before the run: a description, not a reading |
| The cited abstract does not address the claim (Track F5) | not tested | not tested | not tested | threshold fixed on SPICED's rated pairs | | 6% of firm-report pairs at one threshold, 29% at the other: no rate proposed | not measured |
| A summary claim against its own evidence sentence (Track G) | the link changes in 100% when the linked sentence is removed | not tested | not tested | the link is right in 45% of cases at its cut (InSciOut), under the 0.80 bar set before the run | | a sentence is linked for 35% of firm-report and 37% of peer-paper summary claims | the run replays to the same hash; split-half not measured |

Claim by claim, the hedge-aware claim scale moves the stated way in 77% to 84% of firmer rewrites and 77% to 79% of softer ones; today's scale in 16% to 20% and 49% to 55%.

Tracks B to K, added as each ran. Repeatable is the split-half reliability (stepped up to full length) over key claims and over odd and even pages, and the rank correlation across the two PDF extraction paths; the bar set before the run is 0.70 on both splits.

What sits behind the gap columns: with the human strength label in place of the word lists, the gap finds 83% of past-limit sentences and is right in 82% (rank correlation 0.81 against 0.43); with the indexers' design in place of the design reader, 69% and 56% (0.54). On firm reports, reading strength with the published model in the word lists' place changes the furthest gap in 43% of scored reports.

## The readers behind the numbers

A candidate above is built from readers. These are the readers measured this session; each cell says where the figure comes from.

| Reader | Labeled biomedical sentences (Yu; macro-F1) | Press-release statements (InSciOut; macro-F1, rank correlation with the coders' seven levels) | Firm-report rewrites: one step firmer moves the reading the stated way | Same-step rewrite moves it | In the gap, with the indexers' design as the limit (rank correlation with the gold gap) |
|---|---|---|---|---|---|
| Strength: the word lists, today's scale | 0.708 | 0.45, 0.14 | 11% | 0% | 0.54 |
| Strength: the word lists, hedge-aware scale | the same labels | the same | 78% (partly by construction: the templates use the lists' words) | 0% | 0.51 |
| Strength: sparse linear model (Track H) | 0.710 (0.763 with the lists' cues, not fully held out) | 0.43, 0.01 | 11% to 16% | 22% | 0.47 (0.57 with the cues) |
| Strength: the published neural model | 0.873 | 0.54, 0.40 | 16% | 2% to 5% | not computed (it was trained on these labels); the human labels give 0.81 |

| Reader | PubMed abstracts: share read, share right | Open-access full text, methods section | Press releases (InSciOut) | Firm reports |
|---|---|---|---|---|
| Design: the word lists | 51%, 77% | 74%, 65% | 10% read, 33% right | reads a design in 34% (624 of 1,854); no gold |
| Design: sparse linear model (Track H) | 90% right over all held-out abstracts; 99% at the word lists' coverage | 88% right over all | 17% right over all; ties the word lists at their coverage (13 of 36) | no gold; names the swapped-in design in 96% (stronger) and 74% (weaker); has no "none of these" answer |

| Reader | Against a part-of-speech tagger (kappa) | Rewrite test (past tense, "in this study") |
|---|---|---|
| Scope, version 1: present tense | 0.05 | fails (36% drop the mark) |
| Scope, version 2: present tense | 0.78 | passes on its own verb placement (97%), fails on the tagger's (80%) |
| Scope, version 1 and 2: subject has a quantifier | 0.19 and 0.54 | the general-truth mark passes for both only because the prefix is itself a sample word |

| Reader | News statement to its press-release sentence: top-three recall, top-one precision |
|---|---|
| Evidence link: by position (what the engine does) | 0.18, 0.06 |
| Evidence link: word matching | 0.55, 0.29 |
| Evidence link: sentence encoder | 0.63, 0.30 |
| Evidence link: both | 0.64, 0.33 (0.45 where the two agree) |

Marketing requirement table (Track J): puts 3% and 8% of the Federal Trade Commission's quoted example claims in the row the Commission treats them under (15% and 25% reading each example's first sentence); marks none of the Green Guides' ten unqualified general claims as general.
