// ─────────────────────────────────────────────────────────────────────────────
// Disclosed-absence detection.
//
// An absence of evidence that is openly stated (a subject declined to comment,
// "we did not verify", "in my experience") is honest hedging, not a hidden gap.
// When a claim's absence is disclosed, its nullSeverity is lowered (Part A), and
// analyze.js suppresses the unsupported-assertion penalty on that claim when the
// disclosed severity falls below 'flag'.
//
// Only an explicit statement of absence counts (evidence-detection Part 3b,
// Dec. 20, 2026). Until then any Hyland hedge cue counted as well, so a
// sentence that said "may" was treated as disclosing that it had no evidence.
// A hedge already lowers a sentence's certainty tier (measure/certainty.js);
// counting it a second time, as a disclosure, excused the sentence twice for
// one word. A hedge says how sure the writer is, not that the evidence is
// missing.
// ─────────────────────────────────────────────────────────────────────────────

// Right-of-reply / explicit-absence phrasing (shared with the journalism
// right-of-reply signal).
export const RIGHT_OF_REPLY =
  /\b(declined to comment|did not respond to (a )?requests? for comment|could not be reached for comment)\b/i

export const EXPLICIT_ABSENCE =
  /\b(declined to comment|did not respond to (a )?requests? for comment|could not be reached for comment|we did not verify|we have not verified|could not (be )?(independently )?verified?|unable to (confirm|verify)|in my experience|no data (were|was) available)\b/i

/**
 * @param {string} text
 * @param {import('./types.js').RubricConfig} rubric
 * @returns {boolean}
 */
export function isDisclosedAbsence(text, rubric) { // eslint-disable-line no-unused-vars
  return EXPLICIT_ABSENCE.test(text)
}
