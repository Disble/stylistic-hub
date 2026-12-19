/** How many rows a list asks for at a time. */
export const PAGE_SIZE = 25

/** How long the search waits after the last key before the list is asked again. */
export const SEARCH_DELAY_MS = 300

/** The filters every list takes and the totals can add up. */
export const COMMON_FILTERS = [
  'from',
  'to',
  'documentKey',
  'step',
  'model',
  'promptVersion',
  'case',
  'category',
  'severity',
  'analysis'
] as const
