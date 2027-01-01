import type { LlmProgress, LlmStepProgress } from '../../ports/llm'
import { TOOL_KINDS } from './progress.constants'
import type { InquiryProgressState, InquiryStep, InquiryStepRecord } from './progress.types'

/** One model round. */
interface RoundState {
  startedAt: number
}

/** One step while its question runs, with the pending outcome of a tool that returned. */
interface StepRecord extends InquiryStepRecord {
  returnedAt?: number | undefined
  pendingOutcome: 'ok' | 'error'
  pendingResult?: string | undefined
}

/** The API shape of the steps of one question, with running durations counted to `now`. */
export function inquiryStepsOf(state: InquiryProgressState | null, now: number = Date.now()): InquiryStep[] {
  if (state === null) return []
  return state.map((record) => {
    const duration =
      record.endedAt === undefined
        ? now - record.startedAt
        : (record.durationMs ?? record.endedAt - record.startedAt)
    return {
      kind: record.kind,
      state: record.state,
      durationMs: Math.max(0, duration),
      ...(record.query !== undefined ? { query: record.query } : {}),
      ...(record.result !== undefined ? { result: record.result } : {})
    }
  })
}

/** The answer text written so far while the final answer is being written, or nothing. */
export function inquiryPartialOf(state: InquiryProgressState | null): string | undefined {
  if (state === null) return undefined
  const answer = state.findLast((record) => record.kind === 'write_answer' && record.state === 'running')
  return answer?.partial
}

/** The real elapsed time of the whole question, from the first step start to the last end, or now if still open. */
export function inquiryElapsedOf(state: InquiryProgressState | null, now: number = Date.now()): number {
  if (state === null || state.length === 0) return 0
  let first = Infinity
  let last = -Infinity
  for (const record of state) {
    first = Math.min(first, record.startedAt)
    last = Math.max(last, record.endedAt ?? now)
  }
  return Math.max(0, last - first)
}

/** The query of a tool call input, when it is a non-empty string. */
function queryOfInput(input: unknown): string | undefined {
  const query = (input as { query?: unknown } | undefined)?.query
  return typeof query === 'string' && query.length > 0 ? query : undefined
}

/** A short plain text of what a successful tool returned, never an error. */
function resultOfTool(name: string, output: unknown): string | undefined {
  if (typeof output !== 'object' || output === null) return undefined
  const value = output as { outcome?: unknown; results?: unknown; entries?: unknown }
  if (value.outcome === 'not_found') return 'Sin resultados'
  if (value.outcome !== 'found') return undefined
  if (name === 'read_rae_entry') {
    const first = Array.isArray(value.entries)
      ? (value.entries[0] as { title?: unknown } | undefined)
      : undefined
    return typeof first?.title === 'string' && first.title.length > 0 ? first.title : undefined
  }
  if (!Array.isArray(value.results)) return undefined
  return value.results.length === 1 ? '1 resultado' : `${value.results.length} resultados`
}

/** Whether a step is a caller tool rather than the card reading or answer writing. */
function isTool(step: StepRecord): boolean {
  return step.kind !== 'read_card' && step.kind !== 'write_answer'
}

/**
 * Collects one question's steps from the LLM port's progress events. The steps split the question's
 * whole time: each ends when the next starts, one is running until the question ends (parallel tools
 * aside), and a listed step never disappears.
 */
export function createInquiryStepBuilder(
  report?: (state: InquiryProgressState) => void,
  now: () => number = Date.now
) {
  const steps: StepRecord[] = []
  const toolsById = new Map<string, StepRecord>()
  let readCard: StepRecord | undefined
  let writeAnswer: StepRecord | undefined
  let answerFrom: StepRecord | undefined
  let round: RoundState | undefined

  const state = () => steps
  const publish = () => report?.(steps)

  /** Closes a running step at `at`, revealing a returned tool's final state and result. */
  const close = (step: StepRecord, at: number) => {
    step.endedAt = at
    if (isTool(step)) {
      step.state = step.pendingOutcome
      if (step.state === 'ok' && step.pendingResult !== undefined) step.result = step.pendingResult
    } else {
      step.state = 'ok'
      delete step.partial
    }
  }

  const closeRunning = (at: number, shouldClose: (step: StepRecord) => boolean) => {
    for (const step of steps) {
      if (step.endedAt === undefined && shouldClose(step)) close(step, at)
    }
  }

  /** The step still running when writing started. */
  const runningStep = () => steps.findLast((step) => step.endedAt === undefined)

  /** Takes back an early write_answer that was not the final answer, returning its time to the step before it. */
  const withdrawWriteAnswer = (step: StepRecord) => {
    steps.splice(steps.indexOf(step), 1)
    writeAnswer = undefined
    const previous = answerFrom as StepRecord
    previous.endedAt = undefined
    previous.state = 'running'
    if (isTool(previous)) previous.result = undefined
    answerFrom = undefined
  }

  return {
    state,
    finish(): InquiryProgressState {
      closeRunning(now(), () => true)
      publish()
      return state()
    },
    handle(progress: LlmProgress | LlmStepProgress): void {
      switch (progress.type) {
        case 'round-start': {
          const at = now()
          if (writeAnswer !== undefined && writeAnswer.endedAt === undefined) {
            withdrawWriteAnswer(writeAnswer)
          }
          round = { startedAt: at }
          if (readCard === undefined) {
            readCard = {
              key: 'read_card',
              kind: 'read_card',
              state: 'running',
              startedAt: at,
              pendingOutcome: 'ok'
            }
            steps.push(readCard)
          }
          publish()
          return
        }
        case 'answer-start': {
          if (round === undefined) return
          if (writeAnswer !== undefined && writeAnswer.endedAt !== undefined) return
          const at = now()
          if (writeAnswer !== undefined) withdrawWriteAnswer(writeAnswer)
          answerFrom = runningStep()
          closeRunning(at, () => true)
          writeAnswer = {
            key: 'write_answer',
            kind: 'write_answer',
            state: 'running',
            startedAt: at,
            pendingOutcome: 'ok'
          }
          steps.push(writeAnswer)
          publish()
          return
        }
        case 'tool-start': {
          const kind = TOOL_KINDS[progress.name]
          if (kind === undefined) return
          const at = now()
          if (writeAnswer !== undefined && writeAnswer.endedAt === undefined) withdrawWriteAnswer(writeAnswer)
          closeRunning(at, (step) => !isTool(step) || step.returnedAt !== undefined)
          const query = queryOfInput(progress.input)
          const tool: StepRecord = {
            key: progress.id,
            kind,
            state: 'running',
            startedAt: at,
            pendingOutcome: 'ok',
            ...(query === undefined ? {} : { query })
          }
          toolsById.set(progress.id, tool)
          steps.push(tool)
          publish()
          return
        }
        case 'tool-end': {
          const tool = toolsById.get(progress.id)
          if (tool === undefined) return
          const at = now()
          tool.returnedAt = at
          tool.pendingOutcome = progress.outcome
          if (progress.outcome === 'ok') {
            tool.pendingResult = resultOfTool(progress.name, progress.output)
          }
          const parallelRunning = steps.some((step) => step !== tool && step.endedAt === undefined)
          if (parallelRunning) close(tool, at)
          publish()
          return
        }
        case 'round-end': {
          if (round === undefined) return
          const current = round
          round = undefined
          const at = now()
          if (progress.answer) {
            if (writeAnswer === undefined) {
              answerFrom = runningStep()
              closeRunning(current.startedAt, () => true)
              writeAnswer = {
                key: 'write_answer',
                kind: 'write_answer',
                state: 'running',
                startedAt: current.startedAt,
                pendingOutcome: 'ok'
              }
              steps.push(writeAnswer)
            }
            if (writeAnswer.endedAt === undefined) close(writeAnswer, at)
          } else if (writeAnswer !== undefined && writeAnswer.endedAt === undefined) {
            withdrawWriteAnswer(writeAnswer)
          }
          publish()
          return
        }
        case 'writing': {
          if (progress.text === undefined || writeAnswer === undefined) return
          writeAnswer.partial = progress.text
          publish()
          return
        }
        case 'thinking-start':
        case 'thinking-delta':
        case 'checking':
          return
      }
    }
  }
}
