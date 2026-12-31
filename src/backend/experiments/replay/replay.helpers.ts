import { randomUUID } from 'node:crypto'
import { PASS_STEP } from '../../analysis/analysis-workflow'
import type { StaticCheckFinding, StaticChecks } from '../../analysis/static-findings'
import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'
import type { DocumentGenre } from '../../profile/document-context'
import { SPAN_STEPS, type SpanStep } from './replay.constants'
import { ReplayError } from './replay.errors'
import type { RecordedPart, ReplayableSpan, SpanProvenance, TestEdit, TextEdit } from './replay.types'

/** A recorded text as the value it was written from; nothing when it holds none. */
function parsed(text: string | null): unknown {
  return text === null ? undefined : JSON.parse(text)
}

/** What one part read from outside, from the local steps the record kept for it. */
export function recordedPart(detail: RecordedAnalysisDetail, chunkId: string, part: number): RecordedPart {
  const step = (name: string): RecordedSpan | undefined =>
    detail.spans.find(
      (span) => span.kind === 'local' && span.chunkId === chunkId && span.part === part && span.step === name
    )
  const [loaded, checked, saved] = [step('load-profile'), step('static-check'), step('save')]
  if (!loaded || !checked || !saved)
    throw new ReplayError(
      `The record does not hold every step of part ${part} of chunk ${chunkId}, so it cannot be replayed.`
    )
  const { genre } = parsed(loaded.input) as { genre?: DocumentGenre }
  const { instructions } = parsed(saved.input) as { instructions?: string | null }
  return {
    documentKey: loaded.documentKey,
    text: (parsed(checked.input) as { text: string }).text,
    profile: parsed(loaded.output) as string,
    findings: parsed(checked.output) as StaticCheckFinding[],
    genre,
    instructions
  }
}

/**
 * Static checks that answer the findings of the record. The workflow numbers them again in text order,
 * the order they were recorded in, so each keeps its id.
 */
export function recordedChecks(findings: StaticCheckFinding[]): StaticChecks {
  return {
    languageTool: { check: async () => findings },
    echoes: { check: async () => [] },
    groups: async () => ({ spelling: true, styleHabits: false, overusedPhrases: false })
  }
}

/**
 * Where a replayed part leaves its suggestions: nowhere. It runs, gives each suggestion a new id, and
 * touches no analysis of the hub database.
 */
export function throwawayAnalyses(): AnalysisRepository {
  const kept: Pick<AnalysisRepository, 'startChunk' | 'setProgress' | 'clearProgress' | 'completePart'> = {
    startChunk: () => true,
    setProgress: () => {},
    clearProgress: () => {},
    completePart: (_id, _chunkId, _part, suggestions) => suggestions.map(() => randomUUID())
  }
  return kept as AnalysisRepository
}

/** `text` with every edit applied; `matched` gains the edits that changed it. */
function edited<E extends TextEdit>(text: string, edits: readonly E[], matched: Set<E>): string {
  return edits.reduce((current, edit) => {
    if (!current.includes(edit.old)) return current
    matched.add(edit)
    return current.replaceAll(edit.old, () => edit.new)
  }, text)
}

/** Applies one list of edits to a system text and a prompt, saying which edit changed neither. */
function editTexts<E extends TextEdit>(system: string, prompt: string, edits: readonly E[]) {
  const matched = new Set<E>()
  return {
    system: edited(system, edits, matched),
    prompt: edited(prompt, edits, matched),
    missing: edits.find((edit) => !matched.has(edit))
  }
}

/** The pipeline step an edit's pass is run under; nothing for a pass no part runs. */
function passStep(pass: string): string | undefined {
  return (PASS_STEP as Record<string, string | undefined>)[pass]
}

/**
 * The model with the edits applied to what each correction pass sends: its system text, its prompt and the fixed
 * part that names the prompt version. An edit that matches neither text of its pass rejects the call,
 * so a test never runs believing a change was made.
 */
export function withEdits(llm: LlmPort, edits: TestEdit[]): LlmPort {
  if (edits.length === 0) return llm
  return {
    ...llm,
    structuredCall: <T>(input: StructuredCallInput<T>): Promise<T> => {
      const mine = edits.filter((edit) => passStep(edit.pass) === input.step)
      const { system, prompt, missing } = editTexts(input.system, input.prompt, mine)
      if (missing)
        return Promise.reject(
          new ReplayError(`The edit for the ${missing.pass} pass matches nothing: "${missing.old}"`)
        )
      const fixedPrompt = input.fixedPrompt && edited(input.fixedPrompt, mine, new Set())
      return llm.structuredCall({ ...input, system, prompt, ...(fixedPrompt && { fixedPrompt }) })
    }
  }
}

/** Whether `step` is one of the catalogued steps a test may send again. */
function isSpanStep(step: string): step is SpanStep {
  return (SPAN_STEPS as readonly string[]).includes(step)
}

/** The catalogued step `spanId` names, or the refusal saying why the recorded step cannot be sent again. */
function spanStepOf(span: RecordedSpan, spanId: string): SpanStep {
  const step = span.step
  if (step !== null && isSpanStep(step)) return step
  if (step === PIPELINE_STEP.instructions || step === PIPELINE_STEP.correction)
    throw new ReplayError(
      `Step ${spanId} is the ${step} pass of a part: test it through its part, not by its step.`
    )
  throw new ReplayError(
    `Step ${spanId} is ${step === null ? 'no catalogued step' : `the ${step} step`}, which a test cannot send again.`
  )
}

/** Refuses a recorded step that carried pictures the record does not keep, or a profile chat that may have. */
function picturesOf(span: RecordedSpan, spanId: string, step: SpanStep): void {
  if (span.images === true)
    throw new ReplayError(
      `Step ${spanId} carried pictures with its prompt, which the record does not keep, so it cannot be sent again.`
    )
  // A profile chat takes pictures: without the record saying none did, it is not taken for text only.
  if (step === PIPELINE_STEP.profileChat && span.images === null)
    throw new ReplayError(
      `The record did not keep whether step ${spanId} carried pictures, so it cannot be sent again as text.`
    )
}

/**
 * The step `spanId` names, when a test can send it again: a model request of one of `SPAN_STEPS` with the system
 * text, prompt and answer the record kept. Refuses, with what is missing or unsupported, for a step that is not:
 * unknown, no model call, one of the correction passes (tested through its part), failed, missing its text or answer,
 * carried pictures the record does not keep, or a profile chat recorded before the record kept whether it did.
 */
export function replayableSpan(span: RecordedSpan | undefined, spanId: string): ReplayableSpan {
  if (!span) throw new ReplayError(`The record has no step ${spanId}.`)
  if (span.kind !== 'model')
    throw new ReplayError(`Step ${spanId} calls no model, so it cannot be sent again.`)
  const step = spanStepOf(span, spanId)
  if (span.error !== null)
    throw new ReplayError(`The recorded request ${spanId} failed, so it has no answer to compare.`)
  if (span.system === null || span.input === null)
    throw new ReplayError(
      `The record kept no system text or input for step ${spanId}, so it cannot be sent again.`
    )
  if (span.output === null)
    throw new ReplayError(`The record kept no answer for step ${spanId}, so there is nothing to compare.`)
  picturesOf(span, spanId, step)
  return {
    ...span,
    step,
    system: span.system,
    input: span.input,
    answer: JSON.parse(span.output) as Record<string, unknown>
  }
}

/** The recorded system text and prompt of a step with `edits` applied; an edit that matches neither rejects. */
export function spanTexts(
  span: ReplayableSpan,
  edits: readonly TextEdit[]
): { system: string; prompt: string } {
  const { system, prompt, missing } = editTexts(span.system, span.input, edits)
  if (missing) throw new ReplayError(`The edit matches nothing in step ${span.id}: "${missing.old}"`)
  return { system, prompt }
}

/** The model, tier and prompt version a recorded model request ran with; null for one the record does not hold. */
export function provenanceOf(span: RecordedSpan | undefined): SpanProvenance {
  return {
    provider: span?.provider ?? null,
    model: span?.model ?? null,
    fastTier: span?.fastTier ?? null,
    promptVersion: span?.promptVersion ?? null
  }
}

/** The edits of one recorded step stored with a test, under the step they apply to. */
export function stepEdits(step: string, edits: readonly TextEdit[]): TestEdit[] {
  return edits.map(({ old, new: text }) => ({ pass: step, old, new: text }))
}
