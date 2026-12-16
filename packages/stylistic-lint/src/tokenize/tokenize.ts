import { HAS_DIGIT_OR_UNDERSCORE, SENTENCE_END, WORD } from './tokenize.constants.js'
import { insideNotProse, lineBreaks } from './tokenize.helpers.js'
import type { Token } from './tokenize.types.js'

/**
 * Splits `text` into words with UTF-16 offsets into `text` itself. Words with digits or
 * underscores, and words inside links or e-mail addresses, are skipped. Hyphens and apostrophes
 * split words. Paragraphs are separated by line breaks; a sentence ends at `.`, `?`, `!`, `…` or a
 * line break.
 */
export function tokenize(text: string): Token[] {
  const skipped = insideNotProse(text)
  const tokens: Token[] = []
  let paragraph = 0
  let sentence = -1
  let previousEnd = 0

  for (const match of text.matchAll(WORD)) {
    const start = match.index
    const gap = text.slice(previousEnd, start)
    paragraph += lineBreaks(gap)
    // The first word starts the first sentence.
    const sentenceStart = sentence < 0 || SENTENCE_END.test(gap)
    if (sentenceStart) sentence += 1
    previousEnd = start + match[0].length

    if (skipped(start) || HAS_DIGIT_OR_UNDERSCORE.test(match[0])) continue
    tokens.push({
      text: match[0],
      norm: match[0].normalize('NFC').toLowerCase(),
      start,
      end: previousEnd,
      index: tokens.length,
      paragraph,
      sentence,
      sentenceStart
    })
  }
  return tokens
}
