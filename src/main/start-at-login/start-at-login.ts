import { mkdir } from 'node:fs/promises'
import { dirname } from 'node:path'
import { writeAtomic } from '../updates/state'
import { readChoice } from './start-at-login.helpers'
import type { StartAtLogin, StartAtLoginOptions } from './start-at-login.types'

/**
 * The Settings choice of starting the hub with Windows. The hub is in Windows startup only while the user wants it
 * and Word needs the hub; it always starts there in the background, so its window never opens by itself. Turning it
 * off takes the entry out at once, and a saved off choice does so at startup before Word answers.
 */
export function createStartAtLogin({ file, apply }: StartAtLoginOptions): StartAtLogin {
  let wanted = readChoice(file)
  /** Unknown until the Word status is first read: default on waits for Word, never registers before it answers. */
  let wordNeeded: boolean | undefined
  /** The last value given to `apply`, so the same Windows startup state is not written twice. */
  let applied: boolean | undefined

  const applyChoice = (openAtLogin: boolean) => {
    if (applied === openAtLogin) return
    apply(openAtLogin)
    applied = openAtLogin
  }

  // A saved opt-out removes the current entry before Word answers; the default on waits for Word to need the hub.
  if (!wanted) applyChoice(false)

  return {
    get: async () => wanted,
    async set(on) {
      await mkdir(dirname(file), { recursive: true })
      await writeAtomic(file, JSON.stringify({ startAtLogin: on }))
      wanted = on
      if (on) {
        if (wordNeeded !== undefined) applyChoice(wordNeeded)
      } else {
        applyChoice(false)
      }
      return wanted
    },
    wordNeedsHub(needed) {
      wordNeeded = needed
      applyChoice(wanted && needed)
    }
  }
}
