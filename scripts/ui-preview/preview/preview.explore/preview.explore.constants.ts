import type { AnalysisSample, CallSample, SuggestionSample } from './preview.explore.types'

/** How many rows the Explore preview answers at a time, as many as the mockup shows. */
export const EXPLORE_PREVIEW_PAGE = 6

/** How many items each Explore list holds in all, as the mockup's `6 of ...` says. */
export const EXPLORE_PREVIEW_TOTALS = { analyses: 31, requests: 23, suggestions: 61 }

/** Where the preview's 61 suggestions come from, as the mockup's summary says. */
export const EXPLORE_PREVIEW_SOURCES = { requests: 38, analyses: 22 }

/** What the preview's model calls add up to, as the mockup's summary line says: `$3.41 · 812K tokens · 214 suggestions, 97 rejected`. */
export const EXPLORE_PREVIEW_REQUEST_SUMS = { cost: 3.41, tokens: 812_000, suggestions: 214, rejected: 97 }

/** The days between a sample and the same sample shown again further down the list. */
export const EXPLORE_REPEAT_DAYS = 7

/** The mockup's model calls, with invented text. */
export const CALL_SAMPLES: CallSample[] = [
  {
    when: new Date(2026, 11, 17, 19, 9),
    documentKey: '7f3a',
    part: 3,
    preview: 'Habían muchas razones para quedarse, pero ninguna le parecía suficiente. Comenzó a…',
    durationMs: 72000,
    tokens: 41_800,
    cost: 0.19,
    suggestions: 14,
    rejected: 6
  },
  {
    when: new Date(2026, 11, 14, 21, 50),
    documentKey: 'c21e',
    part: 1,
    preview: 'La reunión se llevó a cabo el día de ayer en horas de la mañana, y en la misma se…',
    durationMs: 64000,
    tokens: 38_200,
    cost: 0.17,
    suggestions: 12,
    rejected: 5
  },
  {
    when: new Date(2026, 11, 17, 19, 6),
    documentKey: '7f3a',
    part: 0,
    preview: 'Subió las escaleras para arriba sin detenerse a pensar en lo que dejaba atrás…',
    durationMs: 58000,
    tokens: 36_000,
    cost: 0.16,
    suggestions: 11,
    rejected: 4
  },
  {
    when: new Date(2026, 11, 12, 9, 31),
    documentKey: 'c21e',
    part: 4,
    preview: 'El informe, que fue redactado por el equipo, fue entregado por el director a…',
    durationMs: 51000,
    tokens: 33_400,
    cost: 0.15,
    suggestions: 9,
    rejected: 4
  },
  {
    when: new Date(2026, 11, 15, 8, 14),
    documentKey: '7f3a',
    part: 1,
    preview: 'Nadie sabía a ciencia cierta de que la decisión ya estaba tomada desde antes…',
    durationMs: 47000,
    tokens: 31_900,
    cost: 0.14,
    suggestions: 8,
    rejected: 3
  },
  {
    when: new Date(2026, 11, 10, 17, 22),
    documentKey: '7f3a',
    part: 2,
    preview: 'Volvió a repetir de nuevo la misma pregunta, aunque nadie parecía escucharle…',
    durationMs: 44000,
    tokens: 30_100,
    cost: 0.13,
    suggestions: 7,
    rejected: 3
  }
]

/** The mockup's suggestions, with invented text. */
export const SUGGESTION_SAMPLES: SuggestionSample[] = [
  [new Date(2026, 11, 18, 10, 43), 'El día de hoy', 'Hoy', 'correction', '7f3a', 1],
  [new Date(2026, 11, 17, 19, 9), 'a fin de que', 'para que', 'correction', '7f3a', 4],
  [new Date(2026, 11, 17, 19, 7), 'con anterioridad', 'antes', 'instructions', '7f3a', 2],
  [new Date(2026, 11, 15, 8, 14), 'en el momento en que', 'cuando', 'correction', '7f3a', 2],
  [new Date(2026, 11, 14, 21, 50), 'llevó a cabo', 'hizo', 'correction', 'c21e', 2],
  [new Date(2026, 11, 12, 9, 31), 'dio comienzo', 'comenzó', 'correction', 'c21e', 5]
]

/** The categories and severities the sample suggestions take in turn, invented. */
export const SUGGESTION_KINDS: [category: string, severity: string][] = [
  ['lexico', 'low'],
  ['gramatica', 'high'],
  ['estilo', 'medium'],
  ['puntuacion', 'medium']
]

/** The mockup's analyses. */
export const ANALYSIS_SAMPLES: AnalysisSample[] = [
  [new Date(2026, 11, 18, 10, 42), 'completed', '7f3a', 2, 5, 67_500, 0.21, 23, 136],
  [new Date(2026, 11, 17, 19, 5), 'completed', '7f3a', 6, 13, 214_000, 0.66, 58, 408],
  [new Date(2026, 11, 15, 8, 12), 'completed', '7f3a', 4, 9, 139_000, 0.43, 21, 271],
  [new Date(2026, 11, 13, 16, 20), 'completed', '7f3a', 3, 7, 98_300, 0.3, 16, 189],
  [new Date(2026, 11, 11, 20, 2), 'failed', '7f3a', 3, 3, 41_200, 0.13, 8, 62],
  [new Date(2026, 11, 10, 17, 20), 'completed', '7f3a', 5, 11, 176_000, 0.54, 34, 340]
]

/**
 * The `explore=<list>` scenarios: how the preview gets to Explore the way the author does, by opening a row of the
 * Metrics breakdown. `split` is the breakdown tab to open first (the Step tab is open already), `row` the row to open.
 */
export const EXPLORE_ENTRIES: Record<string, { split?: string; row: string }> = {
  analyses: { split: 'Document', row: 'Chapter 3 draft' },
  calls: { split: 'Step', row: 'Correction' },
  suggestions: { split: 'Case', row: 'Variant' },
  category: { split: 'Category', row: 'gramatica' },
  severity: { split: 'Severity', row: 'high' }
}
