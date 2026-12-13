/** A message with a transcript put in, and where the caret goes after it. */
interface Inserted {
  value: string
  caret: number
}

/**
 * Puts `text` into `draft` in place of the selection `start`..`end`, with a space on each side that would
 * otherwise glue it to a word.
 */
export function insertAtCaret(draft: string, start: number, end: number, text: string): Inserted {
  const before = draft.slice(0, start)
  const after = draft.slice(end)
  const lead = before !== '' && !/\s$/.test(before) ? ' ' : ''
  const trail = after !== '' && !/^\s/.test(after) ? ' ' : ''
  const inserted = `${lead}${text}${trail}`
  return {
    value: `${before}${inserted}${after}`,
    caret: before.length + lead.length + text.length + trail.length
  }
}
