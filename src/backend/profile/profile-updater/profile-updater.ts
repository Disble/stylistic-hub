import type { DocumentRepository } from '../../ports/document-repository'
import type { ProfileUpdater, SaveOutcome } from './profile-updater.types'

/**
 * Serializes profile updates per document, so an analysis and a feedback that overlap do not
 * overwrite each other: each change reads the profile only once the previous one has written it.
 * An in-process queue is enough because the hub runs one backend process.
 */
export function createProfileUpdater(documents: DocumentRepository): ProfileUpdater {
  const queues = new Map<string, Promise<unknown>>()

  /** Runs `task` once every earlier task on the same document has settled. */
  async function queued<T>(documentKey: string, task: () => Promise<T>): Promise<T> {
    const previous = queues.get(documentKey) ?? Promise.resolve()
    const next = previous.catch(() => undefined).then(task)
    queues.set(documentKey, next)
    try {
      return await next
    } finally {
      if (queues.get(documentKey) === next) queues.delete(documentKey)
    }
  }

  return {
    update: (documentKey, change) =>
      queued(documentKey, async () => {
        const current = documents.resolve({ documentKey }).profileMarkdown
        const updated = await change(current)
        if (updated === undefined || updated === current) return false
        documents.updateStyleProfile(documentKey, updated)
        return true
      }),

    save: (documentKey, profileMarkdown, expectedUpdatedAt) =>
      queued(documentKey, async (): Promise<SaveOutcome> => {
        const current = documents.get(documentKey)
        if (!current) return 'not_found'
        if (current.profileUpdatedAt !== expectedUpdatedAt) return 'conflict'
        documents.updateStyleProfile(documentKey, profileMarkdown)
        return 'saved'
      })
  }
}
