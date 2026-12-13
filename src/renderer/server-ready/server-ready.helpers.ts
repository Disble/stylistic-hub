import { UNREACHABLE } from './server-ready.constants'

/** Whether `reason` says the local server could not be reached, as opposed to it answering with a failure. */
export function isUnreachable(reason: unknown): boolean {
  return UNREACHABLE.test(reason instanceof Error ? reason.message : String(reason))
}
