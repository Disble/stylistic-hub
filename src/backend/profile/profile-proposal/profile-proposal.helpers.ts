import type { LlmProgress } from '../../ports/llm'
import type { ProposalEvent } from './profile-proposal.types'

/** The stage events the model's own progress stands for, or the thinking text it sends. */
export function eventOf(progress: LlmProgress): ProposalEvent {
  switch (progress.type) {
    case 'thinking-start':
      return { type: 'stage', stage: 'thinking' }
    case 'thinking-delta':
      return { type: 'thinking', text: progress.text }
    case 'writing':
      return { type: 'stage', stage: 'writing' }
    case 'checking':
      return { type: 'stage', stage: 'checking' }
  }
}

/** The prompt, told that the pictures after it are the user's: a model reads them as part of the request. */
export function withImagesNote(prompt: string, count: number): string {
  if (count === 0) return prompt
  const pictures = count === 1 ? 'one image' : `${count} images`
  return `${prompt}\n\nThe user attached ${pictures} to this request; they follow this message.`
}
