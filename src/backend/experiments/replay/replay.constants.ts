import type { Step } from '../../ports/workflow-engine'

/** Steps run at once, with no store: a replay is never retried and never resumed. */
export const INLINE: Step = {
  run: (_name, fn) => fn(),
  child: () => Promise.reject(new Error('A replayed part starts no workflow.'))
}
