import React from 'react'
import { Link } from 'react-router-dom'
import { FIGURES as F, percent, perHundred, count } from './figures.js'

/**
 * Why Evidence Hedge exists: the essay that opens the Method page, and the same
 * essay at an address of its own (WhyPage.jsx, `standalone`). Paragraphs only,
 * with no heading. The wording is final and is Kyle Sellers’s: do not edit a
 * sentence here without asking. `npm run check:philosophy` holds the rules the
 * wording follows, and the figures come from philosophy-figures.json.
 *
 * On the Method page a section link stays on the page; at the essay’s own
 * address the same words lead to the Method page.
 */
export default function Philosophy({ standalone = false }) {
  const section = (id, words) => (standalone ? <Link to={`/method#${id}`}>{words}</Link> : <a href={`#${id}`}>{words}</a>)
  return (
    <>
      <p>
        A report that announces a finding as settled fact is asking to be believed on credit. The reader pays in
        belief at once, and the report promises to produce the evidence on demand. Scrupulous writers print the
        terms of that credit inside the sentence, using small qualifying words called hedges. A hedge such as
        “suggests” or “among the people surveyed” marks the point where the evidence stops.
      </p>
      <p>
        Hedges are the first casualties of editing, because a hedge thickens a sentence and gives the sentence a
        doubtful sound. Deleting a hedge inserts no falsehood, which is what makes the deletion so respectable.
        Suppose a survey found that sixty-one percent of the people surveyed said they were more productive at
        home. Strike “said” and “of the people surveyed,” and the sentence now boasts a measured gain in
        productivity. The survey measured nothing and merely collected what respondents believed about
        themselves. The inflation needs no liar, since the editors who prune a finding usually know less about
        the survey than the analyst who drafted the finding.
      </p>
      <p>
        The standard that such editing violates is proportion, under which the firmness of a claim rises and
        falls with the strength of the evidence for the claim. Faulting the wording of a claim therefore
        requires no knowledge of whether the claim is correct, and Evidence Hedge is software written to find
        such faults one sentence at a time. For each claim in a document, the program gauges how forcefully the
        claim is worded and combs the same document for supporting evidence. The program then sets the wording
        beside the evidence for the reader to compare. Until the tests described next, the program also boiled
        each document down to a single score.
      </p>
      <p>
        {section('testing', 'The same scrutiny was then turned on Evidence Hedge')}, and the program flunked.
        The first test took {count(F.citationRaised.n)} real documents, some from journals and some from
        companies. In each document the test picked out the main claims, the few assertions on which the whole
        argument depends. Every main claim that named no source was handed a citation mark, a bracketed number
        pointing to an entry in the reference list of the same document. No other word was touched, so a reader
        gained no new evidence. The score nevertheless rose in {percent(F.citationRaised)} of the documents. The
        second test took {count(F.firmerMoved.n)} documents and stiffened one main claim in each by a single
        degree of certainty, leaving the evidence untouched. Overstatement of that kind is the fault the program
        was built to catch, yet the score stirred in only {percent(F.firmerMoved)} of the documents. The
        comparison is lopsided, because the first test doctored several claims per document and the second
        doctored one. The program had also been designed to reward citations, which accounts for part of the
        first result. The score was still far more impressed by bracketed numbers than by overstated claims.
      </p>
      <p>
        The same fate awaits any reader confined to the document. A citation mark asserts that proof exists
        elsewhere, in a study the reader has not opened. The mark looks identical whether the study vindicates
        the claim or refutes the claim. A cheque behaves the same way, because a cheque looks identical whether
        the account is flush or overdrawn. A report therefore reads the same, word for word, whether the cited
        study reached one conclusion or the opposite conclusion. A reader judging by the text alone, whether a
        person or a computer program, awards the same grade in both cases. The text of a report reveals how the
        report portrays the evidence. Only the cited study settles whether the evidence supports the claim, and
        somebody has to open the study.
      </p>
      <p>
        One species of overstatement is visible without leaving the report. Some reports describe the underlying
        study as a single survey and then declare that one thing causes another. A single survey establishes no
        cause, so the mismatch lies in plain view. Catching such mismatches was the chief duty of Evidence
        Hedge, and the program proved inept. The trial used published medical abstracts for which people had
        already recorded how strongly each conclusion was worded and what kind of study supported the
        conclusion. Judged against those records, {percent(F.markedRight)} of the sentences the program branded
        as overstated were overstated.
      </p>
      <p>
        The score was withdrawn from Evidence Hedge once those tests were finished. One measure survived every
        test, and the survivor is the humblest measure the program produces. The measure records {section('method-stated', 'whether a report says how the underlying work was done')}, for
        example by naming a survey or a trial. Stripping the method sentences from a document moved the measure
        in {perHundred(F.methodFell)} documents. Adding citation marks to a document never moved the measure. A
        statement of method earns attention for the same reason a hedge does. After editors have weeded the
        hedges out of individual sentences, the statement of method is the last surviving place where a reader
        learns how much evidence supports the claims. The program found a statement of method in {percent(F.methodStated)} of {count(F.methodStated.n)} industry
        reports. The remaining reports either describe no method or describe the method in vocabulary the
        program does not recognize.
      </p>
      <p>
        Documents of the same kind now steer public decisions about artificial intelligence, which takes the
        problem well beyond consulting firms and their clients. A safety report that an artificial intelligence
        company issues about the company’s own model is one example. A forecast about jobs from an organization
        that profits from one answer is another. In both examples the organization making the claim also ran the
        study, and the officials reading the document seldom have the hours to check the study. The first reader
        is increasingly a language model, a text-generating program asked to rule on whether the evidence is
        sound. <a href="https://arxiv.org/abs/2402.10669">One published test</a> showed language models two
        answers to a question and asked which answer was better. The models leaned toward the answer with
        references attached, even though the references were fabricated.
      </p>
      <p>
        Writers adapt to the readers who grade them, so a ubiquitous reader that rewards long reference lists
        breeds reports with long reference lists. Readers then face claims shorn of hedges and garnished with
        citation marks added to raise a grade.
      </p>
      <p>
        Six questions still apply to any report, and the answers are checkable against the pages of the report.
        The questions ask what work was done, who or what was studied, how many were studied, when the work took
        place, who paid, and what the work leaves unproven. A report that answers the six questions hands
        readers the means to dispute the claims in the report, and a claim open to dispute is the only kind of
        claim that deserves belief. A report that answers none of the six is immune to disproof, and immunity to
        disproof is no evidence of being right. Evidence Hedge now displays the answers a report gives to the
        six questions and sets each main claim beside the evidence offered for the claim. The program issues no
        overall verdict, because a verdict is a confident sentence and the tests showed that the program had not
        earned the confidence.
      </p>
    </>
  )
}
