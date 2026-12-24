# Claim lanes: report-page copy candidates (Part H)

Drafts only. None of this ships in this change set: no component reads a lane, and the brief is unchanged (`check:targets`). Each line follows Delgam's copy rules (plain words, the reader's terms, no scale names) and the evidence section's list of words never shown to readers. None says whether a claim is true; each says what the claim needs and what the report gives it. The examples below are made up for this page, not taken from any report.

The lines are the templates in `src/engine/lanes/copy.js`, with "the document" read as "the report" on a report page. `check:lanes` and `check:gap` hold those templates over the gold corpus, the fixtures and the constructed cases.

## The page's one-line legend

> Each claim is held to the rule its kind of claim answers to. A finding from a study is held to what the study's design can show. A finding the firm reports is held to what the report says about how it was found. A claim about a product or service is held to the evidence that kind of claim needs. A claim the report attributes to someone is held to whether it names them.

## One line per lane

### Academic: the study design sets the limit

No new line. The report page uses the brief's key-claim line as it stands (`gapCopy.js`, `keyClaimLine`), for example:

> It says open-plan offices cause stress. The one-time survey it rests on can show that two things go together. It goes two steps past that.

### Corporate: what the report discloses sets the limit

When the report says how the finding was reached:

> Held to what the report says it did: its one-time survey. It goes one step past that.

When it does not, the claim gets no number. This is a verdict in its own right, not a low score, and the page never averages it with numbers:

> The report does not say how this was found, so it cannot be appraised.

With the disclosure line under it (AACODS, read item by item):

> The report says who is responsible and when the work was done, not how the work was done.

### Marketing: the claim sets what it needs

The line names what the claim requires first, then what the report supplies, then the distance. The requirement comes from the kind of claim, not from the report's design.

> As a health or safety benefit, this claim needs randomized, controlled human testing, evidence that one thing causes the other. The report supplies its one-time survey. That is two steps short.

> As a claim that names its own support ("studies show"), it needs the support it names. The report names none.

> As an environmental benefit, it needs competent and reliable scientific evidence for the benefit it names. The report supplies nothing.

> As a benefit with a figure on it, it needs a measurement of that figure. The report supplies its own measurement.

General praise ("the most trusted partner in the industry") needs nothing, so it gets no line and no flag. If the page has to account for every claim, the quiet form, unflagged and outside every count:

> General praise, with nothing in it to measure.

### Journalism: attribution sets the limit

> Attributed to a named source and reported as theirs.

> Attributed to sources it does not name, and reported as theirs.

> It names no source for this.

## For Kyle to decide before any of this ships

1. Whether the marketing line names the authority behind each requirement (the FTC's substantiation policy, the Green Guides), or keeps it on the Method page. The draft keeps it off the claim line.
2. Whether "cannot be appraised" is shown per claim, counted in the headline, or both. 48% of firm-report claims would carry it under the current lanes (`checks/reports/claim-lanes/lanes.json`), and the per-claim measure cannot be bounded tightly while they are left out (COMPLETION_REPORT.md, Part G).
3. Whether general praise shows the quiet line or nothing.
4. Whether the legend names the four lanes (study, firm, product, reported) or only the rule each claim is held to, as drafted.
