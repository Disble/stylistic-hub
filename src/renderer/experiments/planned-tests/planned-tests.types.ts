import type { ExperimentTest } from '../../../shared/bridge'
import type { StartTest } from '../use-start-test'

/** One change a test makes to a prompt: the text it replaces in one pass, and what replaces it. */
export type PromptEdit = ExperimentTest['edits'][number]

/** Which recorded text of a step a change is in: its system text, or the prompt it received. */
export type PromptText = 'system' | 'prompt'

/** One line shown of a place a change is in: around it, taken out, or put in; numbered as in the recorded text. */
export interface DiffLine {
  kind: 'context' | 'removed' | 'added'
  number: number
  text: string
}

/** One place of a recorded text a change replaces, with a line of context on each side. */
export interface Place {
  /** The match offset in the recorded text; every exact occurrence has its own. */
  at: number
  /** The number of the first and the last line shown. */
  first: number
  last: number
  lines: DiffLine[]
}

/** One change of a test, numbered as shown, with every place the recorded text holds it; none when it is not recorded. */
export interface PromptChange {
  number: number
  /** Its zero-based place in the stored plan's edits; copies in other places share it. */
  editIndex: number
  edit: PromptEdit
  places: Place[]
  /** How many lines the recorded text has; null when the change is not placed. */
  total: number | null
  /** The whole recorded text the change is in; null when the change is not placed. */
  text: string | null
}

/** The changes a test makes to one text of one step, with the version of the prompt the record names. */
export interface ChangeGroup {
  key: string
  pass: string
  /** Null for the changes the record does not place. */
  where: PromptText | null
  version: string | null
  /** The recorded part or parts of this source when more than one part is replayed; null otherwise. */
  part: string | null
  changes: PromptChange[]
}

/** What a test's changes come to, said above them. */
export interface Intro {
  title: string
  /** Said only when several changes run together. */
  text: string | undefined
}

/** What the planned tests of step 2 need. */
export interface PlannedTestsProps {
  /** Every test of the experiment: the planned ones are shown, numbered among all of them. */
  tests: ExperimentTest[]
  starting: StartTest
  /** Whether to end with the way to the canvas: not when the canvas step is shown below. */
  canvasLink: boolean
  onOpenCanvas: () => void
  /** The author wants the recorded analysis at the part a test replays. */
  onOpenPart: (testId: string) => void
}

/** What one planned test needs. */
export interface PlannedTestProps {
  test: ExperimentTest
  /** Its place among the experiment's tests, from 1. */
  number: number
  /** The author already asked to start it. */
  asked: boolean
  onStart: () => void
  onOpenPart: () => void
}

/** What the changes to one text of one step need. */
export interface ChangeGroupProps {
  group: ChangeGroup
  /** Whether the record shows where the changes go; false for a test of one recorded step, whose text is not read here. */
  located: boolean
}

/** What the whole recorded text of a change needs: the group it is in, the change and the text the record holds. */
export interface WholePromptProps {
  group: ChangeGroup
  change: PromptChange
  text: string
  open: boolean
  onClose: () => void
}
