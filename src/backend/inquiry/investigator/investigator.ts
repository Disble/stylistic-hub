import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { LlmTool, StructuredCallInput, ToolLlmPort } from '../../ports/llm'
import type {
  InquiryAlternatives,
  InquiryAnswer,
  InquiryCallOptions,
  InquiryThread
} from '../conversation/conversation.types'
import { createInquiryStepBuilder, inquiryElapsedOf, inquiryStepsOf } from '../progress'
import { WEB_CONSENT_ANSWER } from './investigator.constants'
import {
  answerOf,
  instructionsOf,
  needsWebConsent,
  promptOf,
  refusesExternalEvidence
} from './investigator.helpers'
import { investigatorAnswerSchema, investigatorAnswerWithAlternativesSchema } from './investigator.schema'

/**
 * Answers a question about one suggestion with one model call and no write. The model sees only the
 * thread's fixed context, its completed turns without old citation markers and the question; it rejects
 * when the call fails or the answer is empty. It runs through the port's tool capability with the call's
 * tools, cleans uncited markers, returns only the sources the answer cites and records what tools ran.
 * The web tool is offered by the caller only when allowWeb is true, and webSuggested is kept only without it.
 * An unambiguous request for external evidence without permission answers with the fixed consent offer
 * before any model or tool call; with permission the model handles the question with the web tool. An explicit
 * refusal keeps the model path and drops any web suggestion it returns.
 */
export async function askInvestigator(
  llm: ToolLlmPort,
  { context, turns }: InquiryThread,
  question: string,
  signal?: AbortSignal,
  tools: LlmTool[] = [],
  allowWeb = false,
  options: InquiryCallOptions = {}
): Promise<InquiryAnswer> {
  if (needsWebConsent(question, allowWeb)) {
    signal?.throwIfAborted()
    return answerOf({ answer: WEB_CONSENT_ANSWER, webSuggested: true }, [], false)
  }
  const alternatives = options.alternatives === true
  const builder = options.onProgress ? createInquiryStepBuilder(options.onProgress) : undefined
  const request: StructuredCallInput<{
    answer: string
    webSuggested?: true | undefined
    alternatives?: InquiryAlternatives | undefined
  }> = {
    system: instructionsOf(allowWeb, alternatives),
    prompt: promptOf({ context, turns }, question, options.currentText),
    schema: alternatives ? investigatorAnswerWithAlternativesSchema : investigatorAnswerSchema,
    step: PIPELINE_STEP.editorialInquiry,
    ...(signal ? { signal } : {}),
    ...(options.model === undefined ? {} : { model: options.model }),
    ...(builder
      ? {
          onProgress: (progress) => builder.handle(progress),
          onStepProgress: (progress) => builder.handle(progress)
        }
      : {})
  }
  const { answer, toolCalls } = await llm.callWithTools({ ...request, tools })
  const result = answerOf(
    answer,
    toolCalls,
    allowWeb || refusesExternalEvidence(question),
    alternatives ? context.card : undefined
  )
  if (!builder) return result
  const state = builder.finish()
  return { ...result, steps: inquiryStepsOf(state), elapsedMs: inquiryElapsedOf(state) }
}
