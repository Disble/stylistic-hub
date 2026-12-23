import { isSpanTest } from '../../../../src/renderer/experiments/test-verdict'
import type { HubBridge } from '../../../../src/shared/bridge'
import { FIRST, PROBLEM, RUN_MS, START_SCENES } from './preview.experiments.constants'
import {
  cardsOf,
  dashAnalysis,
  experimentsOf,
  replayOf,
  startAnalysis,
  startItem,
  summaryOf
} from './preview.experiments.helpers'
import { synonymsAnalysis } from './preview.experiments.synonyms.helpers'
import type { ExperimentsScene } from './preview.experiments.types'

/**
 * The Experiments screens over invented experiments, for the scene `exp=<scene>`: the developer switch on, an agent
 * that called, the experiments of the mockup and the analysis the problem was found in. Starting a planned test makes
 * it run for a few seconds and end done, as the server would. The start scenes also lend Datasets the recorded
 * analysis the suggestion belongs to, and opening the experiment from it adds it to the list as the server would.
 */
export function experimentsPreview(scene: ExperimentsScene): Pick<HubBridge, 'developer' | 'experiments'> & {
  analysis: HubBridge['observability']['analysis']
  analyses?: HubBridge['observability']['analyses']
} {
  const starting = START_SCENES.includes(scene)
  const stored = experimentsOf(scene)
  const find = (id: string) => stored.find((experiment) => experiment.id === id)
  const cards = cardsOf(scene)
  return {
    developer: {
      get: () => Promise.resolve({ metrics: true, experiments: true }),
      set: (change) => Promise.resolve({ metrics: true, experiments: true, ...change }),
      agent: () =>
        Promise.resolve({
          address: 'https://localhost:41730/api/v1/observability/mcp',
          tokenFile: 'C:\\Users\\Ana\\AppData\\Roaming\\stylistic-hub\\agent-token',
          lastRequestAt: new Date().toISOString()
        })
    },
    experiments: {
      open: (name, suggestionId) => {
        const id = crypto.randomUUID()
        const now = new Date().toISOString()
        stored.push({
          ...FIRST,
          id,
          name,
          state: 'open',
          problem: {
            suggestionId,
            analysisId: PROBLEM.analysisId,
            chunkId: PROBLEM.chunkId,
            part: PROBLEM.part
          },
          createdAt: now,
          updatedAt: now,
          tests: []
        })
        return Promise.resolve(id)
      },
      list: () => Promise.resolve(structuredClone(stored.map((experiment) => summaryOf(experiment, cards)))),
      get: (id) => Promise.resolve(structuredClone(find(id)!)),
      startTest: (testId) => {
        const test = stored.flatMap(({ tests }) => tests).find(({ id }) => id === testId)!
        test.state = 'running'
        setTimeout(() => {
          const done = isSpanTest(test)
            ? experimentsOf('span-result')[0]!.tests[0]!
            : experimentsOf('done')[0]!.tests[1]!
          Object.assign(test, { state: 'done', result: done.result, finishedAt: new Date().toISOString() })
        }, RUN_MS)
        return Promise.resolve(structuredClone(test))
      },
      close: (id) => {
        const found = find(id)!
        found.state = 'closed'
        return Promise.resolve(structuredClone(found))
      },
      testRecord: (testId) => Promise.resolve(replayOf(testId)),
      canvas: (id) =>
        Promise.resolve(structuredClone(cards.filter(({ experimentId }) => experimentId === id))),
      choose: (cardId, choice) => {
        const card = cards.find(({ id }) => id === cardId)!
        card.choice = choice
        return Promise.resolve(structuredClone(card))
      },
      comment: (cardId, text) => {
        const card = cards.find(({ id }) => id === cardId)!
        card.comment = text
        return Promise.resolve(structuredClone(card))
      }
    },
    analysis: () =>
      Promise.resolve(
        scene === 'planned-changes' ? synonymsAnalysis() : starting ? startAnalysis() : dashAnalysis()
      ),
    ...(starting && { analyses: () => Promise.resolve({ items: [startItem()], total: 1 }) })
  }
}
