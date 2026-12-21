import type { ExperimentTest, ObservabilityAnalysisDetail, ObservabilitySpan } from '../../../shared/bridge'
import { partsOf, stepLabel } from '../../datasets/recorded-parts'
import { formatCost } from '../../metrics/format'
import { partsLine } from '../test-card'
import { COUNT_WORDS, NO_CHANGE, NOT_PLACED, TEXT_NAMES } from './planned-tests.constants'
import type {
  ChangeGroup,
  DiffLine,
  Intro,
  Place,
  PromptChange,
  PromptEdit,
  PromptText
} from './planned-tests.types'

/** `1 change`, `3 changes`. */
function counted(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** The model requests of `pass` recorded for the selected parts, in the selected order. */
function spansOf(
  detail: ObservabilityAnalysisDetail,
  test: ExperimentTest,
  pass: string
): ObservabilitySpan[] {
  return test.parts.flatMap(({ chunkId, part }) =>
    detail.spans.filter(
      (span) => span.kind === 'model' && span.step === pass && span.chunkId === chunkId && span.part === part
    )
  )
}

/** `Part 1`, or `Parts 1 and 2` for the same source variant shared by several parts. */
function joinedParts(labels: string[]): string {
  if (labels.length === 1) return labels[0]!
  const names = labels.map((label) => label.replace(/^Part /, ''))
  return `Parts ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** The lines taken out and put in around the changed block, with how many equal lines it keeps on each side. */
function diffOf(before: string[], after: string[]) {
  let lead = 0
  while (lead < before.length && lead < after.length && before[lead] === after[lead]) lead += 1
  let trail = 0
  while (
    trail < before.length - lead &&
    trail < after.length - lead &&
    before[before.length - 1 - trail] === after[after.length - 1 - trail]
  )
    trail += 1
  return {
    lead,
    trail,
    removed: before.slice(lead, before.length - trail),
    added: after.slice(lead, after.length - trail)
  }
}

/** The shown diff lines of one place: context before and after, then the lines taken out and put in. */
function shownLinesOf(
  lines: string[],
  start: number,
  stop: number,
  removed: string[],
  added: string[]
): DiffLine[] {
  const shown: DiffLine[] = []
  if (start > 0) shown.push({ kind: 'context', number: start, text: lines[start - 1]! })
  for (const [index, line] of removed.entries())
    shown.push({ kind: 'removed', number: start + index + 1, text: line })
  for (const [index, line] of added.entries())
    shown.push({ kind: 'added', number: start + index + 1, text: line })
  if (stop < lines.length)
    shown.push({
      kind: 'context',
      number: stop + 1 + added.length - removed.length,
      text: lines[stop]!
    })
  return shown
}

/**
 * The lines around the text at `at` that the edit replaces: the lines it changes, those it takes out and those it puts
 * in, and one line of context on each side. Lines before the change are numbered as recorded, lines after it as they
 * come once the change is made.
 */
function placeAt(text: string, lines: string[], at: number, { old, new: put }: PromptEdit): Place {
  const end = at + old.length
  const blockStart = text.lastIndexOf('\n', at - 1) + 1
  const blockEnd = text.indexOf('\n', end) < 0 ? text.length : text.indexOf('\n', end)
  const firstLine = text.slice(0, at).split('\n').length - 1
  const before = text.slice(blockStart, blockEnd).split('\n')
  const after = (text.slice(blockStart, at) + put + text.slice(end, blockEnd)).split('\n')
  const { lead, trail, removed, added } = diffOf(before, after)
  const start = firstLine + lead
  const stop = firstLine + before.length - trail
  const shown = shownLinesOf(lines, start, stop, removed, added)
  return {
    at,
    first: shown[0]?.number ?? start + 1,
    last: shown.at(-1)?.number ?? start + 1,
    lines: shown
  }
}

/** Every place of `text` the edit replaces, as the replay replaces them all. */
function placesOf(text: string, edit: PromptEdit): Place[] {
  const lines = text.split('\n')
  const places: Place[] = []
  for (let at = text.indexOf(edit.old); at >= 0; at = text.indexOf(edit.old, at + edit.old.length))
    places.push(placeAt(text, lines, at, edit))
  return places
}

/** The recorded text of a step a change can be in. */
function textOf(span: ObservabilitySpan | undefined, where: PromptText): string | null | undefined {
  return where === 'system' ? span?.system : span?.input
}

/** One distinct recorded source variant an edit is in, with the part labels where it appears. */
interface SourceVariant {
  where: PromptText
  version: string | null
  text: string
  parts: string[]
}

/** Adds one recorded text variant where `edit` has an exact match; nothing when it is unavailable or absent. */
function addVariant(
  edit: PromptEdit,
  span: ObservabilitySpan,
  where: PromptText,
  label: string,
  variants: Map<string, SourceVariant>,
  located: Set<string>
) {
  const text = textOf(span, where)
  if (typeof text !== 'string' || !text.includes(edit.old)) return
  const version = span.promptVersion ?? null
  const key = `${where}|${version ?? ''}|${text}`
  const variant = variants.get(key) ?? { where, version, text, parts: [] }
  if (!variant.parts.includes(label)) variant.parts.push(label)
  variants.set(key, variant)
  located.add(label)
}

/** Every distinct source variant of `edit` among the spans of the selected parts, and the parts that hold it. */
function variantsOf(
  edit: PromptEdit,
  spans: ObservabilitySpan[],
  labelOf: (chunkId: string, part: number) => string
) {
  const variants = new Map<string, SourceVariant>()
  const located = new Set<string>()
  for (const span of spans) {
    const label = labelOf(span.chunkId ?? '', span.part ?? 0)
    for (const where of ['system', 'prompt'] as const) addVariant(edit, span, where, label, variants, located)
  }
  return { variants, located }
}

/** Adds one edit to each source variant group it matches, keeping the part labels of shared variants. */
function addVariants(
  editIndex: number,
  edit: PromptEdit,
  variants: Map<string, SourceVariant>,
  groupParts: Map<string, string[]>,
  add: (
    key: string,
    fields: Pick<ChangeGroup, 'pass' | 'where' | 'version' | 'part'>,
    change: Omit<PromptChange, 'number'>
  ) => void
) {
  for (const [variantKey, variant] of variants) {
    const key = `${edit.pass}|${variantKey}`
    add(
      key,
      { pass: edit.pass, where: variant.where, version: variant.version, part: null },
      {
        editIndex,
        edit,
        places: placesOf(variant.text, edit),
        total: variant.text.split('\n').length,
        text: variant.text
      }
    )
    const parts = groupParts.get(key) ?? []
    for (const label of variant.parts) if (!parts.includes(label)) parts.push(label)
    groupParts.set(key, parts)
  }
}

/** Adds the explicit unavailable entry of an edit for the selected parts where no source held it. */
function addUnavailable(
  editIndex: number,
  edit: PromptEdit,
  missing: string[],
  add: (
    key: string,
    fields: Pick<ChangeGroup, 'pass' | 'where' | 'version' | 'part'>,
    change: Omit<PromptChange, 'number'>
  ) => void
) {
  if (missing.length === 0) return
  add(
    `${edit.pass}|unavailable|${missing.join(',')}`,
    { pass: edit.pass, where: null, version: null, part: joinedParts(missing) },
    { editIndex, edit, places: [], total: null, text: null }
  )
}

/** Assigns each configured edit one number in the order it first appears, keeping copies on the same number. */
function numberChanges(groups: Map<string, ChangeGroup>, groupParts: Map<string, string[]>, multi: boolean) {
  let next = 0
  const numbers = new Map<number, number>()
  for (const group of groups.values()) {
    const parts = groupParts.get(group.key)
    if (multi && parts && parts.length > 0) group.part = joinedParts(parts)
    for (const change of group.changes) {
      if (!numbers.has(change.editIndex)) numbers.set(change.editIndex, ++next)
      change.number = numbers.get(change.editIndex)!
    }
  }
}

/**
 * A test's changes grouped by step and by each distinct recorded source variant they are in, in the order they first
 * come, and numbered in the order shown. A configured edit keeps one number across its copies and locations; one the
 * record does not place is kept, in a group of its step with no text.
 */
export function groupsOf(
  test: ExperimentTest,
  detail: ObservabilityAnalysisDetail | undefined
): ChangeGroup[] {
  const groups = new Map<string, ChangeGroup>()
  const groupParts = new Map<string, string[]>()
  const labels = new Map<string, string>()
  if (detail) {
    for (const entry of partsOf(detail)) labels.set(`${entry.chunkId}|${entry.part}`, entry.label)
  }
  const labelOf = (chunkId: string, part: number) =>
    labels.get(`${chunkId}|${part}`) ?? `Part ${part + 1} of chunk ${chunkId}`
  const multi = test.parts.length > 1
  const add = (
    key: string,
    fields: Pick<ChangeGroup, 'pass' | 'where' | 'version' | 'part'>,
    change: Omit<PromptChange, 'number'>
  ) => {
    const found = groups.get(key) ?? { key, ...fields, changes: [] }
    found.changes.push({ number: 0, ...change })
    groups.set(key, found)
  }
  for (const [editIndex, edit] of test.edits.entries()) {
    const spans = detail ? spansOf(detail, test, edit.pass) : []
    const { variants, located } = variantsOf(edit, spans, labelOf)
    if (variants.size === 0) {
      add(
        `${edit.pass}|`,
        { pass: edit.pass, where: null, version: null, part: null },
        { editIndex, edit, places: [], total: null, text: null }
      )
      continue
    }
    addVariants(editIndex, edit, variants, groupParts, add)
    if (multi) {
      const missing = test.parts
        .map(({ chunkId, part }) => labelOf(chunkId, part))
        .filter((label) => !located.has(label))
      addUnavailable(editIndex, edit, missing, add)
    }
  }
  numberChanges(groups, groupParts, multi)
  if (test.spanId !== undefined) for (const group of groups.values()) group.located = false
  return [...groups.values()]
}

/** How many configured edits a test's changes hold, in how many steps. */
function changeCount(groups: ChangeGroup[]): { changes: number; steps: number } {
  const edits = new Map<number, string>()
  for (const group of groups)
    for (const change of group.changes) edits.set(change.editIndex, change.edit.pass)
  return { changes: edits.size, steps: new Set(edits.values()).size }
}

/** What a test's changes come to: how many configured edits, in how many steps, and that several run together in one replay. */
export function introOf(groups: ChangeGroup[], parts: number): Intro {
  const { changes, steps } = changeCount(groups)
  if (changes === 0) return { title: NO_CHANGE, text: undefined }
  const title = `${counted(changes, 'change')} in ${counted(steps, 'step')}`
  if (changes === 1) return { title, text: undefined }
  return {
    title: `${title}, applied together in one replay`,
    text: `The replay runs the whole analysis of ${parts === 1 ? 'the part' : 'the parts'} with all ${COUNT_WORDS[changes] ?? changes} changes at once, so you see how they work together, not each one alone.`
  }
}

/** What the changes of a test of one recorded step come to, said above them. */
export function spanIntroOf(groups: ChangeGroup[]): Intro {
  const { changes, steps } = changeCount(groups)
  if (changes === 0) return { title: NO_CHANGE, text: undefined }
  const title = `${counted(changes, 'change')} in ${counted(steps, 'step')}`
  if (changes === 1) return { title, text: undefined }
  return {
    title: `${title}, applied together in one replay`,
    text: `The replay sends the recorded step again with all ${COUNT_WORDS[changes] ?? changes} changes at once, so you see how they work together, not each one alone.`
  }
}

/** The parts a test replays as the record numbers them, `part 3` or `parts 1 and 3`; by chunk when the record lacks one. */
export function replayedParts(
  parts: ExperimentTest['parts'],
  detail: ObservabilityAnalysisDetail | undefined
): string {
  const recorded = detail ? partsOf(detail) : []
  const numbers = parts.map(({ chunkId, part }) =>
    recorded.find((entry) => entry.chunkId === chunkId && entry.part === part)?.label.slice('Part '.length)
  )
  if (numbers.some((entry) => entry === undefined)) return partsLine(parts)
  if (numbers.length === 1) return `part ${numbers[0]}`
  return `parts ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`
}

/** `About $0.13 · 6 model requests`: what the record says replaying the parts will cost. */
export function costLine({ cost, requests }: ExperimentTest['estimate']): string {
  return `About ${formatCost(cost)} · ${counted(requests, 'model request')}`
}

/** `Step Correction · system text · prompt 12912dfc0bad`: the step, the text and the version of a group. */
export function groupTitle({ pass, where, version, part }: ChangeGroup): string {
  return [
    `Step ${stepLabel(pass)}`,
    ...(where === 'system' ? [TEXT_NAMES.system.toLowerCase()] : []),
    ...(where && version ? [`prompt ${version}`] : []),
    ...(part ? [part] : [])
  ].join(' · ')
}

/** `· lines 13–15 of 82`, the places joined with `and`; that it is not recorded for a change the record does not place. */
export function whereLine({ places, total }: PromptChange): string {
  if (places.length === 0) return NOT_PLACED
  return `· lines ${places.map(({ first, last }) => `${first}–${last}`).join(' and ')} of ${total}`
}

/** One line as it is read: its number, a minus or a plus for a line taken out or put in, and its text. */
export function lineText({ kind, number, text }: DiffLine): string {
  const sign = kind === 'removed' ? '− ' : kind === 'added' ? '+ ' : ''
  return `${number} ${sign}${text}`
}

/** The title of the whole recorded text of a group: `System text of Correction, as recorded`. */
export function wholeTitle({ pass, where, version, part }: ChangeGroup): string {
  return [
    `${TEXT_NAMES[where ?? 'prompt']} of ${stepLabel(pass)}, as recorded`,
    ...(part && version ? [`prompt ${version}`] : []),
    ...(part ? [part] : [])
  ].join(' · ')
}
