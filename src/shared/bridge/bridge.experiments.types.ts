import type { z } from 'zod'
import type {
  CanvasCardSchema,
  ExperimentDetailSchema,
  ExperimentSummarySchema,
  TestSchema
} from '../experiments'

/** An experiment on the list, with what its tests add up to: what `GET /experiments` answers. */
export type ExperimentSummary = z.infer<typeof ExperimentSummarySchema>

/** The suggestion an experiment starts from, with where the record says it was made. */
export type ExperimentProblem = NonNullable<ExperimentSummary['problem']>

/** One test of an experiment: its state, estimate and, once done, what it spent and its counts per part. */
export type ExperimentTest = z.infer<typeof TestSchema>

/** One experiment with its tests, the newest last. */
export type ExperimentDetail = z.infer<typeof ExperimentDetailSchema>

/** What model requests cost: money, tokens and how many requests. */
export type ExperimentUsage = ExperimentTest['estimate']

/** What a replayed part came to, in counts, against what the author did with the recorded one. */
export type ExperimentPartResult = NonNullable<ExperimentTest['result']>['parts'][number]

/** The counts of one replayed part. */
export type ExperimentComparison = ExperimentPartResult['comparison']

/** One card on an experiment's canvas: its kind and the data that kind draws, where it is and what the user picked. */
export type CanvasCard = z.infer<typeof CanvasCardSchema>

/** The kind of a canvas card. */
export type CanvasCardKind = CanvasCard['kind']

/** The data of the card of kind `K`. */
export type CanvasCardOf<K extends CanvasCardKind> = Extract<CanvasCard, { kind: K }>
