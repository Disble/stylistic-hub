/** The hint shown on the line that invites the first rule. */
export const HINT = 'Type a rule, for example: Vocativos: separar con comas'

/** A rule's Markdown prefix: the list mark and, when the rule has one, its severity emoji, with their spaces. */
export const RULE_PREFIX = /^\s*[-*+]\s+(?:(🔴|🟡)\s*)?/u

/** A heading's `#` marks and the space after them. */
export const HEADING_PREFIX = /^#{1,6}\s+/

/** The number the theme names each kind of heading line by. */
export const HEADING_LEVEL: Partial<Record<LineKind, number>> = { title: 1, section: 2, sub: 3 }

/** The severity a rule's emoji stands for; a rule without one is a criterion. */
export const SEVERITIES: Record<string, 'red' | 'amber'> = { '🔴': 'red', '🟡': 'amber' }

/** What a line is, for the space the live view leaves above it. */
export type LineKind = 'title' | 'section' | 'sub' | 'rule' | 'text'

/** The space, in px, a line of each kind asks for above and below itself; the larger of the two between neighbours is the gap. */
export const MARGINS: Record<LineKind, { top: number; bottom: number }> = {
  title: { top: 0, bottom: 14 },
  section: { top: 18, bottom: 8 },
  sub: { top: 14, bottom: 6 },
  rule: { top: 0, bottom: 0 },
  text: { top: 0, bottom: 0 }
}

/** How a line shows: as the hint for the first rule, being edited, or at rest. */
export type LineMode = 'hint' | 'editing' | 'rest'

/** The class each mode adds. */
export const MODE_CLASS: Record<LineMode, string> = {
  hint: 'cm-rule-hint',
  editing: 'cm-active-line',
  rest: ''
}
