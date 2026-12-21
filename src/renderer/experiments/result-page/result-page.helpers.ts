import type {
  ExperimentComparison,
  ExperimentPartResult,
  ExperimentTest,
  ObservabilityAnalysisDetail
} from '../../../shared/bridge'
import {
  type Paragraph,
  type PartSuggestion,
  type RecordedPart,
  PART_STEPS,
  partsOf,
  stepLabel
} from '../../datasets/recorded-parts'
import { formatLocalDay, formatMoment } from '../../metrics/format'
import { fieldsOf, stepsOf, type Step } from '../../metrics/analysis-view'
import { rowName } from '../../metrics/metrics-breakdown'
import { formatCost } from '../../metrics/format'
import type { ExploreRow } from '../../metrics/explore-view/explore-table'
import { READING_WORDS, readingToneOf, totalsOf } from '../test-verdict'
import { MOVED_ROWS, OUTPUT_LIMIT, STEP_FACTS, STEP_STATES, TABS } from './result-page.constants'
import type { SpanProvenance, StepEntry, TestView, TrailInput, TrailStep } from './result-page.types'

/** Where a part is: the chunk and its number in it. */
type PartRef = Pick<ExperimentPartResult, 'chunkId' | 'part'>

/** The part of `detail` a result is about; nothing when the analysis does not hold it. */
export function partIn(
  detail: ObservabilityAnalysisDetail,
  { chunkId, part }: PartRef
): RecordedPart | undefined {
  return partsOf(detail).find((entry) => entry.chunkId === chunkId && entry.part === part)
}

/** How the author reads a part: `Part 2` as the Datasets screens count it, and by its own number when the record lacks it. */
export function partLabel(recorded: ObservabilityAnalysisDetail, ref: PartRef): string {
  return (partIn(recorded, ref)?.label ?? `Part ${ref.part + 1}`).toLowerCase()
}

/** The day and time a test finished, or was planned when it never did. */
function testedAt(test: ExperimentTest): string {
  return formatMoment(test.finishedAt ?? test.createdAt)
}

/** The title of a test's screens: its day, and the part when one is shown. */
export function titleOf(test: ExperimentTest, part: string | undefined): string {
  const day = formatLocalDay(test.finishedAt ?? test.createdAt)
  return part ? `Test of ${day}, ${part}` : `Test of ${day}, whole analysis`
}

/** The prompt version of the last request a step made for a part in `detail`; nothing when it made none. */
function versionOf(detail: ObservabilityAnalysisDetail, ref: PartRef, step: string): string | undefined {
  return (
    partIn(detail, ref)
      ?.spans.filter((span) => span.step === step && span.kind === 'model')
      .at(-1)?.promptVersion ?? undefined
  )
}

/** What the test changed, in words: the passes it edited, with the prompt version before and after when the record has both. */
function changedLine(
  test: ExperimentTest,
  view: Pick<TestView, 'recorded' | 'replay'>,
  ref: PartRef | undefined
): string {
  if (test.edits.length === 0) return 'nothing (the hub as it is)'
  return [...new Set(test.edits.map(({ pass }) => pass))]
    .map((pass) => {
      const before = ref && versionOf(view.recorded, ref, pass)
      const after = ref && versionOf(view.replay, ref, pass)
      const versions = before && after ? ` ${before} → ${after}` : ''
      return `${stepLabel(pass)}, prompt${versions}`
    })
    .join(' · ')
}

/** The line under a result's title: the document, when it was recorded and tested, the watched point and the change. */
export function describedBy({ test, recorded, replay }: TestView, ref: PartRef | undefined): string {
  const started = recorded.spans.map(({ startedAt }) => startedAt).sort()[0]
  return [
    rowName('document', recorded.documentKey, recorded.documentTitle),
    ...(started ? [`recorded on ${formatMoment(started)}`] : []),
    `tested on ${testedAt(test)}`,
    ...(ref ? [] : [`${test.parts.length} parts`]),
    test.watchedSuggestionId ? `watching ${test.watchedSuggestionId.slice(0, 8)}` : 'no objective',
    `changed: ${changedLine(test, { recorded, replay }, ref)}`
  ].join(' · ')
}

/** A string of a stored suggestion's body, or nothing for any other value. */
function textOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

/** A suggestion the test added, as a paragraph: the sentence it quotes with the words it changes marked in place. */
export function addedParagraph(added: Record<string, unknown>, index: number): Paragraph {
  const anchor = textOf(added.anchor) ?? ''
  const replacement = textOf(added.suggestedText)
  const context = textOf(added.context) ?? anchor
  const at = anchor ? context.indexOf(anchor) : -1
  const suggestion: PartSuggestion = {
    id: `added-${index}`,
    spanId: null,
    origin: 'model',
    decision: null,
    anchor,
    replacement,
    reason: textOf(added.justification),
    context,
    at: at < 0 ? null : { start: at, end: at + anchor.length }
  }
  if (at < 0) return [{ kind: 'suggestion', suggestion }]
  const pieces: Paragraph = [
    { kind: 'text', text: context.slice(0, at) },
    { kind: 'suggestion', suggestion },
    { kind: 'text', text: context.slice(at + anchor.length) }
  ]
  return pieces.filter((segment) => segment.kind === 'suggestion' || segment.text !== '')
}

/** The steps of the part the strip lists: those either side ran, each with what the replay did with it. */
export function stepEntries(
  test: ExperimentTest,
  recorded: RecordedPart | undefined,
  replay: RecordedPart | undefined
): StepEntry[] {
  const ran = (part: RecordedPart | undefined, key: string) =>
    part?.spans.some((span) => span.step === key) ?? false
  return PART_STEPS.filter(({ key }) => ran(recorded, key) || ran(replay, key)).map(({ key, label }) => {
    const model = [recorded, replay].some((part) =>
      part?.spans.some((span) => span.step === key && span.kind === 'model')
    )
    const state = !model
      ? key === 'save'
        ? STEP_STATES.only
        : STEP_STATES.reused
      : !ran(replay, key)
        ? STEP_STATES.none
        : test.edits.some(({ pass }) => pass === key)
          ? STEP_STATES.changed
          : STEP_STATES.ran
    return { key, label, state }
  })
}

/** The step of `detail` that is `key` in the part `ref`; nothing when that side did not run it. */
export function stepOf(detail: ObservabilityAnalysisDetail, ref: PartRef, key: string): Step | undefined {
  return detail.spans.length === 0
    ? undefined
    : stepsOf(detail).find(
        ({ span }) => span.step === key && span.chunkId === ref.chunkId && span.part === ref.part
      )
}

/** The facts of a step the Step detail tab lists for one side, in the order the mockup lists them. */
export function factsOf(step: Step | undefined): [string, string][] {
  if (!step) return []
  const fields = fieldsOf(step)
  return STEP_FACTS.flatMap((name) => {
    const field = fields.find(([label]) => label === name)
    return field ? [[field[0], field[1]] as [string, string]] : []
  })
}

/** What the counts of a part are about: how many suggestions it had, what is left out and what the author did with the rest. */
export function introOf(comparison: ExperimentComparison, watched: boolean): string {
  const { totalBefore, accepted, rejected } = comparison
  const undecided = totalBefore - accepted - rejected
  const decided = `you accepted ${accepted}, rejected ${rejected}${undecided > 0 ? ` and left ${undecided} undecided` : ''}`
  return watched
    ? `The recorded part had ${totalBefore + 1} suggestions. The watched suggestion is not counted here, which leaves ${totalBefore}: ${decided}. Each count is read against what an unchanged flow can lose.`
    : `The recorded part had ${totalBefore} suggestions: ${decided}. Each count is read against what an unchanged flow can lose.`
}

/** A figure of the counts, with the words that say what it counts. */
function movedRow(
  key: keyof typeof MOVED_ROWS,
  value: string,
  reading: ExploreRow['cells'][number]
): ExploreRow {
  const [name, note] = MOVED_ROWS[key]
  return {
    key,
    cells: [
      { kind: 'note', text: name, note, strong: true },
      { kind: 'note', text: value, strong: true },
      reading
    ]
  }
}

/** The rows of the counts of one part; `cost` is what the test spent when it ran only this part. */
export function movedRows({ comparison }: ExperimentPartResult, cost: number | undefined): ExploreRow[] {
  const none = readingCell(null)
  const reading = readingCell(comparison.label)
  return [
    movedRow('lost', `${comparison.acceptedLost} of ${comparison.accepted}`, reading),
    movedRow('back', `${comparison.rejectedBack} of ${comparison.rejected}`, none),
    movedRow(
      'same',
      `${comparison.sameReplacement} of ${comparison.accepted - comparison.acceptedLost} kept`,
      none
    ),
    movedRow('total', `${comparison.totalNow} now, ${comparison.totalBefore} before`, none),
    movedRow('added', String(comparison.added.length), none),
    ...(cost === undefined
      ? []
      : [movedRow('cost', `${formatCost(cost)} for this test`, { kind: 'muted', text: '' })])
  ]
}

/** The reading of a loss as the cell of a table draws it. */
function readingCell(label: ExperimentComparison['label']): ExploreRow['cells'][number] {
  if (!label) return { kind: 'muted', text: 'No reading' }
  return {
    kind: 'pill',
    text: READING_WORDS[label],
    tone: readingToneOf(label)
  }
}

/** The rows of the table of several parts: one per part, which opens its result, and the totals of all of them. */
export function wholeRows({ test, recorded }: TestView, onPart: (part: number) => void): ExploreRow[] {
  const parts = test.result?.parts ?? []
  const all = totalsOf(parts)
  return [
    ...parts.map((result, index) => {
      const { comparison } = result
      return {
        key: `${result.chunkId}|${result.part}`,
        cells: [
          {
            kind: 'link',
            text: partIn(recorded, result)?.label ?? `Part ${result.part + 1}`,
            onOpen: () => onPart(index)
          },
          `${comparison.acceptedLost} of ${comparison.accepted}`,
          readingCell(comparison.label),
          `${comparison.rejectedBack} of ${comparison.rejected}`,
          `${comparison.totalNow} now, ${comparison.totalBefore} before`,
          String(comparison.added.length)
        ]
      } satisfies ExploreRow
    }),
    {
      key: 'all',
      cells: [
        { kind: 'note', text: `All ${parts.length} parts`, strong: true },
        { kind: 'note', text: `${all.acceptedLost} of ${all.accepted}`, strong: true },
        { kind: 'muted', text: 'Read each part' },
        { kind: 'note', text: `${all.rejectedBack} of ${all.rejected}`, strong: true },
        { kind: 'note', text: `${all.totalNow} now, ${all.totalBefore} before`, strong: true },
        { kind: 'note', text: String(all.added), strong: true }
      ]
    }
  ]
}

/** The model, tier and prompt version a side of a replayed step ran with, and nothing for what the record does not hold. */
export function provenanceFacts({ model, fastTier, promptVersion }: SpanProvenance): [string, string][] {
  return [
    ...(model === null ? [] : [['Model', model] as [string, string]]),
    ...(fastTier === null ? [] : [['Fast tier', fastTier ? 'used' : 'not used'] as [string, string]]),
    ...(promptVersion === null ? [] : [['Prompt version', promptVersion] as [string, string]])
  ]
}

/** An answer of a recorded step as the record kept it, written out in full. */
export function answerText(answer: Record<string, unknown>): string {
  return JSON.stringify(answer, null, 2)
}

/** The answer of a step as text, cut where it is long. */
export function shown(output: string | null | undefined): string {
  if (!output) return 'The record kept no answer for this step.'
  return output.length > OUTPUT_LIMIT ? `${output.slice(0, OUTPUT_LIMIT)}\n[…]` : output
}

/** Where the crumb of a part leads: the table of parts when there are several, else back to the Result tab from another tab. */
function partCrumb(input: TrailInput): TrailStep {
  const { experiment, test, nav, tab, setTab } = input
  const label = `Test ${input.number} · ${input.label}`
  if (input.several) return { label, onOpen: () => nav.result(experiment.id, test.id, 'all') }
  return tab === 'result' ? { label } : { label, onOpen: () => setTab('result') }
}

/** The trail above a result screen: the list, the experiment, the test's part and the tab when it is not the first. */
export function trailOf(input: TrailInput): TrailStep[] {
  const { experiment, nav, tab } = input
  const start: TrailStep[] = [
    { label: 'Experiments', onOpen: nav.list },
    { label: experiment.name, onOpen: () => nav.page(experiment.id) }
  ]
  if (input.label === undefined) return [...start, { label: `Test ${input.number} · whole analysis` }]
  const name = TABS.find(([key]) => key === tab)?.[1] ?? ''
  return [...start, partCrumb(input), ...(tab === 'result' ? [] : [{ label: name }])]
}
