import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { LlmTool, StructuredCallInput, ToolLlmPort } from '../../ports/llm'
import type { InquiryThread } from '../conversation/conversation.types'
import { INVESTIGATOR_INSTRUCTIONS } from './investigator.constants'
import { investigatorAnswerSchema } from './investigator.schema'

/**
 * Answers a question about one suggestion with one model call and no write. The model sees only the thread's
 * fixed context, its completed turns and the question; it rejects when the call fails or the answer is empty.
 * It runs through the port's tool capability with the call's tool list (empty until a source exists).
 */
export async function askInvestigator(
  llm: ToolLlmPort,
  { context, turns }: InquiryThread,
  question: string,
  signal?: AbortSignal,
  tools: LlmTool[] = []
): Promise<string> {
  const request: StructuredCallInput<{ answer: string }> = {
    system: INVESTIGATOR_INSTRUCTIONS,
    prompt: JSON.stringify({ context, turns, question }, null, 2),
    schema: investigatorAnswerSchema,
    step: PIPELINE_STEP.editorialInquiry,
    ...(signal ? { signal } : {})
  }
  const { answer } = await llm.callWithTools({ ...request, tools })
  return answer.answer
}
