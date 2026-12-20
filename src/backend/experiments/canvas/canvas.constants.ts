import type { CardKind } from '../../ports/experiment-repository'

/** How wide every card is when the agent does not say, in canvas pixels: the proportions of the mockup's cards. */
export const DEFAULT_WIDTH = 290

/** How high each kind of card is when the agent does not say, in canvas pixels. */
export const DEFAULT_HEIGHTS: Record<CardKind, number> = {
  requirements: 250,
  replay_plan: 295,
  progress: 295,
  result: 295,
  text_before_now: 295,
  choose_one: 230,
  built: 295,
  conclusion: 230
}

/** A card placed with no place goes in a row of this many, then the next row: room for each card and a gap. */
export const AUTO_COLUMNS = 4

/** The distance between two automatic places, across and down. */
export const AUTO_PITCH = { x: 314, y: 330 }
