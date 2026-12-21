import type { CanvasCard, ExperimentTest } from '../../../shared/bridge'
import type { StepEntry } from './tests-step.types'

/** The message the author copies for the agent to work on the experiment: `Work on the experiment "Name" in Stylistic Hub.` */
export function agentMessage(name: string): string {
  return `Work on the experiment "${name}" in Stylistic Hub.`
}

/**
 * What step 2 shows, read from the store without changing it: each test once in the order it was planned, numbered
 * among all of them, and then each stored card once in the order it was kept, under its own id. Both views read this
 * same list: the list draws the tests and cards in it, and the canvas draws its cards at their stored places and the
 * tests no card shows.
 */
export function stepEntriesOf(tests: ExperimentTest[], cards: readonly CanvasCard[]): StepEntry[] {
  return [
    ...tests.map((test, index): StepEntry => ({
      kind: 'test',
      key: `test:${test.id}`,
      test,
      number: index + 1
    })),
    ...cards.map((card): StepEntry => ({ kind: 'card', key: `card:${card.id}`, card }))
  ]
}
