import { randomUUID } from 'node:crypto'
import { messageOf, Problem } from '../../analysis/errors'
import type { Feedback } from '../feedback'
import { FEEDBACK_WORKFLOW } from '../feedback-workflow'
import type { FeedbackRequest, FeedbackServiceDeps } from './feedback-service.types'

/** Records feedback on a suggestion the hub made and learns from it in the background. */
export function createFeedbackService({ analyses, feedback, engine, recorder }: FeedbackServiceDeps) {
  return {
    async submit({ suggestionId, action, comment, proposal, consulted }: FeedbackRequest): Promise<Feedback> {
      if (!analyses.suggestion(suggestionId)) throw new Problem('not_found', `No suggestion ${suggestionId}.`)
      const id = randomUUID()
      const created = feedback.create({
        id,
        suggestionId,
        action,
        ...(comment ? { comment } : {}),
        ...(proposal ? { proposal } : {}),
        ...(consulted ? { consulted } : {})
      })
      await recorder?.recordDecision({
        id,
        suggestionId,
        action,
        hasComment: Boolean(comment),
        ...(proposal ? { proposal } : {}),
        ...(consulted ? { consulted } : {}),
        createdAt: created.createdAt
      })
      try {
        await engine.start(FEEDBACK_WORKFLOW, { feedbackId: id })
      } catch (error) {
        // The add-in sends feedback and forgets it: the failure is answered as the feedback's state.
        feedback.fail(id, messageOf(error))
        return feedback.get(id) as Feedback
      }
      return created
    },

    get(id: string): Feedback {
      const found = feedback.get(id)
      if (!found) throw new Problem('not_found', `No feedback ${id}.`)
      return found
    }
  }
}
