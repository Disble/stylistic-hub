import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { LlmTool, StructuredCallInput, ToolLlmPort } from '../../ports/llm'
import type { InquiryAnswer, InquiryThread } from '../conversation/conversation.types'
import { INVESTIGATOR_INSTRUCTIONS } from './investigator.constants'
import { answerOf, promptOf } from './investigator.helpers'
import { investigatorAnswerSchema } from './investigator.schema'

/**
 * Answers a question about one suggestion with one model call and no write. The model sees only the
 * thread's fixed context, its completed turns without old citation markers and the question; it rejects
 * when the call fails or the answer is empty. It runs through the port's tool capability with the call's
 * tools, cleans uncited markers, returns only the sources the answer cites and records what tools ran.
 */
export async function askInvestigator(
  llm: ToolLlmPort,
  { context, turns }: InquiryThread,
  question: string,
  signal?: AbortSignal,
  tools: LlmTool[] = []
): Promise<InquiryAnswer> {
  const request: StructuredCallInput<{ answer: string }> = {
    system: INVESTIGATOR_INSTRUCTIONS,
    prompt: promptOf({ context, turns }, question),
    schema: investigatorAnswerSchema,
    step: PIPELINE_STEP.editorialInquiry,
    ...(signal ? { signal } : {})
  }
  const { answer, toolCalls } = await llm.callWithTools({ ...request, tools })
  return answerOf(answer.answer, toolCalls)
}
