import type { CanvasCard, ExperimentComparison } from '../../../shared/bridge'
import { BUILT_TAG, CARD_TAG, CARD_TITLES } from './canvas-card.constants'

/** `text` when `value` is text, and nothing when it is anything else. */
function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

/**
 * The words a suggestion a test added changes: the text it replaces and its replacement. The record keeps the whole
 * suggestion as JSON, so a field that is not text leaves the suggestion out rather than draw a guess.
 */
export function addedLine(added: ExperimentComparison['added'][number]): [string, string] | undefined {
  const anchor = textOf(added.anchor)
  const replacement = textOf(added.suggestedText)
  return anchor === undefined || replacement === undefined ? undefined : [anchor, replacement]
}

/** The title in a card's header: the one the agent gave a view it built, the kind's own for a prebuilt card. */
export function titleOf(card: CanvasCard): string {
  return card.kind === 'built' ? card.data.title : CARD_TITLES[card.kind]
}

/** The tag in a card's header: who drew it. */
export function tagOf({ kind }: CanvasCard): string {
  return kind === 'built' ? BUILT_TAG : CARD_TAG
}

/** The test a card is about, when it is one of the cards a test's row is made of. */
export function testOfCard(card: CanvasCard): string | undefined {
  return 'testId' in card.data ? card.data.testId : undefined
}
