import type { CallFigures, StepSample, SuggestionText } from './preview.analysis.types'

/** When the previewed analysis began: the time the mockup's title gives. */
export const ANALYSIS_START = new Date(2026, 11, 18, 10, 42)

/** The steps of the mockup's analysis in time order: two parts of five steps, then the profile update. */
export const STEP_SAMPLES: StepSample[] = [
  ['load-profile', 1, 0, 0.3],
  ['static-check', 1, 0.3, 0.5],
  ['preference-pass', 1, 1, 18],
  ['correction', 1, 19, 6],
  ['correction', 1, 25, 37],
  ['save', 1, 63.7, 0.3],
  ['load-profile', 2, 64, 0.3],
  ['static-check', 2, 64.3, 0.4],
  ['preference-pass', 2, 65, 16],
  ['correction', 2, 81, 42],
  ['save', 2, 123.7, 0.3],
  ['profile-update', 0, 124, 12]
]

/** What each model call used and made, by step and part (0 for none), as the mockup's rows give them. */
export const CALL_FIGURES: Record<string, CallFigures> = {
  'preference-pass:1': [4.1, 8.9, 1.2, 0.04, 5],
  'correction:1': [6.4, 11.2, 2.2, 0.07, 9],
  'preference-pass:2': [3.6, 7.3, 1.0, 0.03, 3],
  'correction:2': [5.0, 8.8, 1.7, 0.05, 6],
  'profile-update:0': [2.4, 2.9, 0.8, 0.02, 0]
}

/** The prompt version of each model step. */
export const PROMPT_VERSIONS: Record<string, string> = {
  'preference-pass': '3f1c9a2',
  correction: 'a41c9e2',
  'profile-update': '77b0d14'
}

/** What the provider said when it refused the fast tier on the first request of the first correction. */
export const FAST_TIER_ERROR = 'The provider refused the fast tier.'

/** The system prompt the mockup shows, with invented text. */
export const SYSTEM_PROMPT =
  'You are a careful copy editor for Spanish prose.\nFollow the style profile and the correction preferences below.\nReturn every suggestion with its case: error, improvement or variant.\n\n## Style profile\n[…]\n\n## Correction preferences\n[…]'

/** The text of the part the mockup shows, with invented text. */
export const PART_TEXT =
  'Habían muchas razones para quedarse, pero ninguna le parecía suficiente. Comenzó a empezar a caminar hacia la estación sin mirar atrás. El día de hoy, pensó, todo sería distinto.\n[…]'

/** The answer of a correction the mockup shows, with invented text. */
export const ANSWER =
  '{\n  "suggestions": [\n    { "case": "error", "original": "Habían muchas razones", "replacement": "Había muchas razones", "reason": "Haber impersonal va en singular." },\n    { "case": "improvement", "original": "Comenzó a empezar a caminar", "replacement": "Empezó a caminar", "reason": "Redundancia." },\n    { "case": "variant", "original": "El día de hoy", "replacement": "Hoy", "reason": "Forma más breve; ambas son válidas." }\n    […]\n  ]\n}'

/** The style profile the first step reads, with invented text. */
export const PROFILE = '# Style profile\n\n## Live patterns\n[…]\n\n## Intervention criteria\n[…]'

/** The findings of the static check, which each part repeats from, as the mockup shows two of them. */
export const FINDINGS = [
  { rule: 'HABER_IMPERSONAL', text: 'Habían muchas razones', message: 'Haber impersonal va en singular.' },
  { rule: 'REDUNDANCIA', text: 'Comenzó a empezar', message: 'Dos verbos con el mismo sentido.' }
]

/** How many findings the static check made and how many suggestions the save stored, by part (counted from 1), as the mockup says. */
export const LOCAL_COUNTS: Record<number, { findings: number; stored: number }> = {
  1: { findings: 6, stored: 14 },
  2: { findings: 3, stored: 9 }
}

/** The suggestions the model calls make, which each call cycles through, with invented text. */
export const SUGGESTION_TEXTS: SuggestionText[] = [
  ['error', 'accept', 'Habían muchas razones', 'Había muchas razones', 'Haber impersonal va en singular.'],
  ['mejora', 'reject', 'Comenzó a empezar a caminar', 'Empezó a caminar', 'Redundancia.'],
  ['variante', null, 'El día de hoy', 'Hoy', 'Forma más breve; ambas son válidas.'],
  ['error', 'accept', 'la reunión se llevó a cabo', 'la reunión se celebró', 'Verbo más preciso.'],
  ['mejora', null, 'en horas de la mañana', 'por la mañana', 'Expresión más natural.'],
  ['variante', 'accept', 'subió para arriba', 'subió', 'Pleonasmo.']
]
