import type { HubBridge } from '../../../../src/shared/bridge'
import { RUN_MS } from './preview.experiments.constants'
import { cardsOf, dashAnalysis, experimentsOf, replayOf, summaryOf } from './preview.experiments.helpers'
import type { ExperimentsScene } from './preview.experiments.types'

/**
 * The Experiments screens over invented experiments, for the scene `exp=<scene>`: the developer switch on, an agent
 * that called, the experiments of the mockup and the analysis the problem was found in. Starting a planned test makes
 * it run for a few seconds and end done, as the server would.
 */
export function experimentsPreview(
  scene: ExperimentsScene
): Pick<HubBridge, 'developer' | 'experiments'> & { analysis: HubBridge['observability']['analysis'] } {
  const stored = experimentsOf(scene)
  const find = (id: string) => stored.find((experiment) => experiment.id === id)
  const cards = cardsOf(scene)
  return {
    developer: {
      get: async () => ({ metrics: true, experiments: true }),
      set: async (change) => ({ metrics: true, experiments: true, ...change }),
      agent: async () => ({
        address: 'https://localhost:41730/api/v1/observability/mcp',
        tokenFile: 'C:\\Users\\Ana\\AppData\\Roaming\\stylistic-hub\\agent-token',
        lastRequestAt: new Date().toISOString()
      })
    },
    experiments: {
      list: async () => structuredClone(stored.map((experiment) => summaryOf(experiment, cards))),
      get: async (id) => structuredClone(find(id)!),
      startTest: async (testId) => {
        const test = stored.flatMap(({ tests }) => tests).find(({ id }) => id === testId)!
        test.state = 'running'
        setTimeout(() => {
          const done = experimentsOf('done')[0]!.tests[1]!
          Object.assign(test, { state: 'done', result: done.result, finishedAt: new Date().toISOString() })
        }, RUN_MS)
        return structuredClone(test)
      },
      close: async (id) => {
        const found = find(id)!
        found.state = 'closed'
        return structuredClone(found)
      },
      testRecord: async (testId) => replayOf(testId),
      canvas: async (id) => structuredClone(cards.filter(({ experimentId }) => experimentId === id)),
      choose: async (cardId, choice) => {
        const card = cards.find(({ id }) => id === cardId)!
        card.choice = choice
        return structuredClone(card)
      },
      comment: async (cardId, text) => {
        const card = cards.find(({ id }) => id === cardId)!
        card.comment = text
        return structuredClone(card)
      }
    },
    analysis: async () => dashAnalysis()
  }
}
