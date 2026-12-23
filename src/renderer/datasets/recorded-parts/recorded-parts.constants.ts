/** The steps of a part, in the order they run: the key the record names each by, and the name the author reads. */
export const PART_STEPS = [
  { key: 'load-profile', label: 'Load profile' },
  { key: 'static-check', label: 'Quick checks' },
  { key: 'instructions', label: 'Preferences pass' },
  { key: 'correction', label: 'Correction' },
  { key: 'save', label: 'Save' }
] as const

/** The steps a part cannot be replayed without: the preferences pass only runs when the author set instructions. */
export const REQUIRED_STEPS = ['load-profile', 'static-check', 'correction', 'save']

/** The words the paragraphs of a part are counted in, as far as they go. */
export const ORDINALS = [
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth'
]

/** The face the author's text is set in, as in the word processor. */
export const TEXT_FACE = "Georgia, 'Times New Roman', serif"
