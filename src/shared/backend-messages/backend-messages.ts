// Messages the backend utilityProcess posts to the main process over `process.parentPort`. A hub or a
// server that does not know a message ignores it, so either side can be older than the other.
import type {
  ApplyFailureMessage,
  LanguageToolWantedMessage,
  LocalAccessUnavailableMessage
} from './backend-messages.types'

/** Whether a message from the backend is an apply failure. */
export function isApplyFailureMessage(message: unknown): message is ApplyFailureMessage {
  const candidate = message as Partial<ApplyFailureMessage> | null
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    candidate.type === 'apply-failure' &&
    typeof candidate.line === 'object' &&
    candidate.line !== null
  )
}

/** Whether a message from the backend asks for the LanguageTool server. */
export function isLanguageToolWantedMessage(message: unknown): message is LanguageToolWantedMessage {
  return (message as Partial<LanguageToolWantedMessage> | null)?.type === 'languagetool-wanted'
}

/** Whether a message from the backend reports that the local access could not listen on an address. */
export function isLocalAccessUnavailableMessage(message: unknown): message is LocalAccessUnavailableMessage {
  const candidate = message as Partial<LocalAccessUnavailableMessage> | null
  return (
    typeof candidate === 'object' &&
    candidate !== null &&
    candidate.type === 'local-access-unavailable' &&
    typeof candidate.address === 'string' &&
    typeof candidate.port === 'number' &&
    typeof candidate.message === 'string'
  )
}
