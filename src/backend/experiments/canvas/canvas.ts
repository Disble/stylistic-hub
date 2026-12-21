import { randomUUID } from 'node:crypto'
import { Problem } from '../../analysis/errors'
import type { CanvasCard } from '../../ports/experiment-repository'
import { AUTO_COLUMNS, AUTO_PITCH, DEFAULT_HEIGHTS, DEFAULT_WIDTH } from './canvas.constants'
import { partOf, testIdsOf } from './canvas.helpers'
import type { CanvasDeps, CanvasService, CardContent, ChoiceData } from './canvas.types'

/** The cards on the canvases of the hub's experiments, kept with the experiment in its store. */
export function createCanvas({ repository }: CanvasDeps): CanvasService {
  /** The card with this id; rejects when there is none. */
  function existing(cardId: string): CanvasCard {
    const card = repository.card(cardId)
    if (!card) throw new Problem('not_found', `No card ${cardId}.`)
    return card
  }

  /** Rejects when a test the content draws from is not a test of the experiment, or has not the part it shows. */
  function checkTests(experimentId: string, content: CardContent): void {
    const shown = partOf(content)
    for (const testId of testIdsOf(content)) {
      const test = repository.test(testId)
      if (test?.experimentId !== experimentId)
        throw new Problem('not_found', `No test ${testId} in experiment ${experimentId}.`)
      if (shown && !test.parts.some(({ chunkId, part }) => chunkId === shown.chunkId && part === shown.part))
        throw new Problem('not_found', `Test ${testId} has no part ${shown.part} of chunk ${shown.chunkId}.`)
    }
  }

  return {
    async cards(experimentId) {
      if (!repository.get(experimentId)) throw new Problem('not_found', `No experiment ${experimentId}.`)
      return repository.cards(experimentId)
    },

    async place({ experimentId, content, ...placement }) {
      if (!repository.get(experimentId)) throw new Problem('not_found', `No experiment ${experimentId}.`)
      checkTests(experimentId, content)
      const count = repository.cards(experimentId).length
      return repository.addCard({
        id: randomUUID(),
        experimentId,
        kind: content.kind,
        x: placement.x ?? (count % AUTO_COLUMNS) * AUTO_PITCH.x,
        y: placement.y ?? Math.floor(count / AUTO_COLUMNS) * AUTO_PITCH.y,
        w: placement.w ?? DEFAULT_WIDTH,
        h: placement.h ?? DEFAULT_HEIGHTS[content.kind],
        data: content.data
      })
    },

    async change({ cardId, content, ...placement }) {
      const card = existing(cardId)
      if (content) {
        if (content.kind !== card.kind)
          throw new Problem(
            'conflict',
            `Card ${cardId} is a ${card.kind} card: remove it to place another kind.`
          )
        checkTests(card.experimentId, content)
      }
      const { x, y, w, h } = placement
      const changed = repository.changeCard(cardId, {
        ...(x !== undefined && { x }),
        ...(y !== undefined && { y }),
        ...(w !== undefined && { w }),
        ...(h !== undefined && { h }),
        ...(content && { data: content.data })
      })
      return changed ?? existing(cardId)
    },

    async remove(cardId) {
      existing(cardId)
      repository.removeCard(cardId)
    },

    async comment(cardId, comment) {
      existing(cardId)
      repository.comment(cardId, comment)
      return existing(cardId)
    },

    async choose(cardId, choice) {
      const card = existing(cardId)
      if (card.kind !== 'choose_one')
        throw new Problem('conflict', `Card ${cardId} is a ${card.kind} card, not a choice.`)
      // The adapters checked the data of a stored card against the schema of its kind when it was written.
      const { options } = card.data as ChoiceData
      if (!options.includes(choice))
        throw new Problem('conflict', `"${choice}" is not one of the options of card ${cardId}.`)
      repository.choose(cardId, choice)
      return existing(cardId)
    }
  }
}
