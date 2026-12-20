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
  'canvas-empty',
  'report',
  'tests',
  'result',
  'result-text',
  'result-step',
  'result-all',
  'start-suggestion',
  'start-dialog',
  'started'
]

/** The scenes that start an experiment from a recorded suggestion: the Datasets screens lead to them. */
export const START_SCENES: readonly ExperimentsScene[] = ['start-suggestion', 'start-dialog', 'started']

/** The clicks, after the recorded analysis is open, that reach each start scene's screen. */
export const START_PATHS: Partial<Record<ExperimentsScene, readonly (readonly [string, string])[]>> = {
  'start-suggestion': [
    ['button', 'Part 2'],
    ['button', 'See why it was suggested']
  ],
  'start-dialog': [
    ['button', 'Part 2'],
    ['button', 'See why it was suggested'],
    ['button', 'Start experiment']
  ],
  started: [
    ['button', 'Part 2'],
    ['button', 'See why it was suggested'],
    ['button', 'Start experiment']
  ]
}

/** The scenes that show a closed experiment: its list line says what it kept, and its page and screens follow. */
export const CLOSED_SCENES: readonly ExperimentsScene[] = [
  'list',
  'closed',
  'report',
  'tests',
  'result',
  'result-text',
  'result-step',
  'result-all'
]

/** The clicks, after the experiment is open, that reach each scene's screen: a selector and the text of what is clicked. */
export const SCENE_PATHS: Partial<Record<ExperimentsScene, readonly (readonly [string, string])[]>> = {
  canvas: [['button', 'Open canvas']],
  'canvas-empty': [['button', 'Open canvas']],
  report: [['button', 'Open report']],
  tests: [['button', 'All tests of this experiment']],
  result: [
    ['button', 'Open report'],
    ['button', 'Test 1']
  ],
  'result-text': [
    ['button', 'Open report'],
    ['button', 'Test 1'],
    ['[role=tab]', 'Text']
  ],
  'result-step': [
    ['button', 'Open report'],
    ['button', 'Test 1'],
    ['[role=tab]', 'Step detail']
  ],
  'result-all': [
    ['button', 'Open report'],
    ['button', 'Test 1 · 2 parts']
  ]
}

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

/**
 * The document of the card the agent built, as the mockup draws it: two bars of accepted suggestions lost, with the
 * line of what an unchanged flow loses. Invented numbers.
 */
export const BUILT_HTML = `
<p class="quiet" style="margin:0 0 6px">Accepted suggestions lost, of 18</p>
<table style="border:0">
  <tr><td style="border:0;width:48px">Dec 19</td><td style="border:0"><div style="height:10px;background:#eee;border-radius:5px"><div style="width:22%;height:10px;background:#0f6cbd;border-radius:5px"></div></div></td><td style="border:0;text-align:right;width:64px">4 of 18</td></tr>
  <tr><td style="border:0">Dec 18</td><td style="border:0"><div style="height:10px;background:#eee;border-radius:5px"><div style="width:33%;height:10px;background:#0f6cbd;border-radius:5px"></div></div></td><td style="border:0;text-align:right">6 of 18</td></tr>
</table>
<p class="quiet" style="margin:8px 0 0">Dashed line: 5 of 18, what an unchanged flow can lose. Numbers from the hub.</p>
`.trim()

/** How long a test started in the preview runs before it ends. */
export const RUN_MS = 4000
