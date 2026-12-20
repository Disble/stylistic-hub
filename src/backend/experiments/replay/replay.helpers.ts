import { randomUUID } from 'node:crypto'
import { PASS_STEP } from '../../analysis/analysis-workflow'
import type { StaticCheckFinding, StaticChecks } from '../../analysis/static-findings'
import type { AnalysisRepository } from '../../ports/analysis-repository'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../ports/observability-reader'
import type { DocumentGenre } from '../../profile/document-context'
import { ReplayError } from './replay.errors'
import type { PromptEdit, RecordedPart } from './replay.types'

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
function edited(text: string, edits: PromptEdit[], matched: Set<PromptEdit>): string {
  return edits.reduce((current, edit) => {
    if (!current.includes(edit.old)) return current
    matched.add(edit)
    return current.replaceAll(edit.old, () => edit.new)
  }, text)
}

/**
 * The model with the edits applied to what each pass sends: its system text, its prompt and the fixed
 * part that names the prompt version. An edit that matches neither text of its pass rejects the call,
 * so a test never runs believing a change was made.
 */
export function withEdits(llm: LlmPort, edits: PromptEdit[]): LlmPort {
  if (edits.length === 0) return llm
  return {
    ...llm,
    structuredCall: <T>(input: StructuredCallInput<T>): Promise<T> => {
      const mine = edits.filter((edit) => PASS_STEP[edit.pass] === input.step)
      const matched = new Set<PromptEdit>()
      const system = edited(input.system, mine, matched)
      const prompt = edited(input.prompt, mine, matched)
      const missing = mine.find((edit) => !matched.has(edit))
      if (missing)
        return Promise.reject(
          new ReplayError(`The edit for the ${missing.pass} pass matches nothing: "${missing.old}"`)
        )
      const fixedPrompt = input.fixedPrompt && edited(input.fixedPrompt, mine, new Set())
      return llm.structuredCall({ ...input, system, prompt, ...(fixedPrompt && { fixedPrompt }) })
    }
  }
}
