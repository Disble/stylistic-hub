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
  'span-planned',
  'span-result',
  'start-suggestion',
  'start-dialog',
  'started',
  'planned-changes'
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
  'result-all',
  'span-result'
]

/**
 * The clicks, after the experiment is open, that reach each scene's screen: a selector and the text of what is
 * clicked. `report` has none: it is the closed experiment's page, whose Results step shows the sections inline like
 * `closed`, and the result scenes open from a finished test's link in that table.
 */
export const SCENE_PATHS: Partial<Record<ExperimentsScene, readonly (readonly [string, string])[]>> = {
  canvas: [['[role=tab]', 'Canvas']],
  'canvas-empty': [['[role=tab]', 'Canvas']],
  tests: [['button', 'All tests of this experiment']],
  result: [['button', 'Test 1']],
  'result-text': [
    ['button', 'Test 1'],
    ['[role=tab]', 'Text']
  ],
  'result-step': [
    ['button', 'Test 1'],
    ['[role=tab]', 'Step detail'],
    ['button', 'Correction']
  ],
  'result-all': [['button', 'Test 1 · 2 parts']],
  'span-result': [['button', 'Test 1']]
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
  question: null,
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

/**
 * The experiment of mockup 6d, invented: optional synonyms the corrector proposes, the question the agent asked, and the
 * part of the recorded analysis its problem is in (the third part, analysed on Dec 19).
 */
export const SYNONYMS = {
  id: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a09',
  name: 'Optional synonyms',
  question:
    'Can we stop optional synonym suggestions without losing the lexical corrections the author accepts?',
  analysisId: 'an-syn',
  chunkId: 'c-1',
  part: 2,
  document: 'Capítulo de prueba',
  text: 'Ya era tarde cuando llegó a la finca. El viejo cruzó despacio el portón y se quedó mirando el patio, donde los perros dormían junto al pozo. Nadie salió a recibirle.',
  correctionVersion: '12912dfc0bad',
  instructionsVersion: 'a83f02c1e9d4',
  expects:
    'The accepted correction stays, even if worded differently, and the rejected synonyms do not come back. Fewer suggestions alone does not count.'
}

/** The lines of the recorded correction system text and instructions prompt that the 6d test changes, by line number. */
export const SYNONYM_LINES = {
  correction: {
    13: 'Corrige ortografía, gramática y puntuación sin cambiar la voz del autor.',
    14: 'Propón mejoras léxicas cuando una palabra admita una opción más precisa.',
    15: 'Explica cada cambio en una frase dirigida al autor.',
    40: 'Categorías: ortografía, gramática, puntuación, léxico, estilo.',
    41: 'Devuelve solo las sugerencias, sin texto adicional.'
  } as Record<number, string>,
  instructions: {
    6: 'Respeta el registro y el vocabulario del autor.',
    7: 'Señala las palabras repetidas o poco precisas.',
    8: 'No reescribas frases enteras.'
  } as Record<number, string>
}

/**
 * The span scenes: one recorded feedback request of the hub, invented, with the answer the record kept and the answer
 * sent again, and the model, tier and prompt version each side ran with.
 */
export const SPAN = {
  id: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a0a',
  name: 'Feedback after the chapter',
  spanId: 'span-feedback-0',
  step: 'feedback',
  expects: 'The feedback ignores deliberate choices and keeps its one useful note.',
  estimate: { cost: 0.02, tokens: 1300, requests: 1 },
  edit: {
    old: 'Explain the original justification.',
    new: 'Explain the concrete issue and skip deliberate choices.'
  },
  before: {
    status: 'updated',
    decisionSummary: 'The author prefers the adverb removed.',
    profileMarkdown: '# Perfil\n- Prefiere frases sin adverbios.'
  },
  after: { status: 'ignored', decisionSummary: 'Sin cambios en el perfil.' },
  provenance: {
    recorded: {
      provider: 'anthropic',
      model: 'claude-sonnet-5-5',
      fastTier: false,
      promptVersion: 'a1b2c3d'
    },
    replay: {
      provider: 'openai',
      model: 'gpt-5-mini',
      fastTier: true,
      promptVersion: 'e5f6a7b'
    }
  }
}

/** How long a test started in the preview runs before it ends. */
export const RUN_MS = 4000
