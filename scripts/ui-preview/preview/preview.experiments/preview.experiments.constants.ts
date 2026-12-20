import type { ExperimentsScene } from './preview.experiments.types'

/** The scenes the harness knows, by name. */
export const EXPERIMENTS_SCENES: readonly ExperimentsScene[] = [
  'list',
  'planned',
  'running',
  'done',
  'failed',
  'closed',
  'canvas',
  'canvas-empty'
]

/** The author's text of the problem part and the suggestion in it, invented; the mockup quotes the same words. */
export const PROBLEM = {
  analysisId: 'an-dash',
  suggestionId: 's-4f2a',
  document: 'Capítulo de prueba',
  first: '—Pasó la tarde en el patio. Nadie le preguntó nada.',
  text: '—No sé qué decirte. —Cerró el libro de cuentas y se levantó de la mesa.',
  anchor: '. —Cerró',
  replacement: ' —cerró',
  chunkId: 'c-1',
  part: 1
}

/** The first experiment of the list, whose page the scenes show. */
export const FIRST = {
  id: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a01',
  name: 'Dialogue dash after speech',
  problem: {
    suggestionId: PROBLEM.suggestionId,
    analysisId: PROBLEM.analysisId,
    chunkId: PROBLEM.chunkId,
    part: PROBLEM.part
  },
  createdAt: '2026-12-18T17:31:00',
  updatedAt: '2026-12-19T22:40:00'
}

/** How long a test started in the preview runs before it ends. */
export const RUN_MS = 4000
