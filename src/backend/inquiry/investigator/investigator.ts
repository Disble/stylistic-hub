import { PIPELINE_STEP } from '../../pipeline/pipeline-catalog'
import type { LlmPort } from '../../ports/llm'
import type { InquiryThread } from '../conversation/conversation.types'
import { INVESTIGATOR_INSTRUCTIONS } from './investigator.constants'
import { investigatorAnswerSchema } from './investigator.schema'

/**
 * Answers a question about one suggestion with one model call and no write. The model sees only the thread's
 * fixed context, its completed turns and the question; it rejects when the call fails or the answer is empty.
 */
export async function askInvestigator(
  llm: LlmPort,
  { context, turns }: InquiryThread,
  question: string,
  signal?: AbortSignal
): Promise<string> {
  const { answer } = await llm.structuredCall({
    system: INVESTIGATOR_INSTRUCTIONS,
    prompt: JSON.stringify({ context, turns, question }, null, 2),
    schema: investigatorAnswerSchema,
    step: PIPELINE_STEP.editorialInquiry,
    ...(signal ? { signal } : {})
  })
  return answer
}
