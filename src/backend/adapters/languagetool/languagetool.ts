import type { StaticChecker, StaticFinding } from '../../ports/static-checker'
import {
  ALLOWLIST,
  CHECK_TIMEOUT_MS,
  LANGUAGE,
  POLL_INTERVAL_MS,
  POLL_TIMEOUT_MS,
  READY_TIMEOUT_MS,
  UNAVAILABLE_PAUSE_MS
} from './languagetool.constants'
import { findingsOf, reasonOf } from './languagetool.helpers'
import { checkResponseSchema } from './languagetool.schema'
import type { LanguageToolCheckerOptions } from './languagetool.types'

/**
 * Checks text against the LanguageTool server the main process runs, with only the allowlisted
 * rules. Each check asks the main process for the server, which starts it on demand and keeps it
 * alive; the first one also waits until the server answers. It never throws: every failure logs one
 * line and answers no findings, so an analysis never fails because of LanguageTool (S9).
 */
export function createLanguageToolChecker({
  access,
  fetch: request,
  log,
  now = Date.now,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
}: LanguageToolCheckerOptions): StaticChecker {
  /** The wait for the server, shared by checks that start together; absent when it must be asked again. */
  let readiness: Promise<boolean> | undefined
  /** Until when the server counts as unavailable after it did not become ready. */
  let pausedUntil = 0

  const answers = async (url: string): Promise<boolean> => {
    try {
      const response = await request(`${url}/v2/languages`, { signal: AbortSignal.timeout(POLL_TIMEOUT_MS) })
      return response.ok
    } catch {
      return false
    }
  }

  const waitUntilReady = async (url: string): Promise<boolean> => {
    const started = now()
    for (;;) {
      if (await answers(url)) return true
      if (now() - started >= READY_TIMEOUT_MS) return false
      await wait(POLL_INTERVAL_MS)
    }
  }

  const ready = (url: string): Promise<boolean> => {
    readiness ??= waitUntilReady(url).then((up) => {
      if (!up) {
        readiness = undefined
        pausedUntil = now() + UNAVAILABLE_PAUSE_MS
        log(`languagetool: not ready after ${READY_TIMEOUT_MS / 1000} s; the part is checked without it`)
      }
      return up
    })
    return readiness
  }

  const post = async (url: string, text: string): Promise<StaticFinding[]> => {
    const response = await request(`${url}/v2/check`, {
      method: 'POST',
      body: new URLSearchParams({
        language: LANGUAGE,
        text,
        enabledRules: ALLOWLIST.join(','),
        enabledOnly: 'true'
      }),
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS)
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const parsed = checkResponseSchema.safeParse(await response.json().catch(() => undefined))
    if (!parsed.success) throw new Error('the answer is not valid')
    return findingsOf(text, parsed.data.matches)
  }

  return {
    async check(text) {
      const { url } = access
      if (url === undefined) {
        log('languagetool: no address; the part is checked without it')
        return []
      }
      access.request()
      if (now() < pausedUntil || !(await ready(url))) return []
      try {
        return await post(url, text)
      } catch (error) {
        // The server may have stopped when idle: the next check asks for it and waits again.
        readiness = undefined
        log(`languagetool: the check failed: ${reasonOf(error)}`)
        return []
      }
    }
  }
}
