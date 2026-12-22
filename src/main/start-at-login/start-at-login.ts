import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { readChoice } from './start-at-login.helpers'
import type { StartAtLogin, StartAtLoginOptions } from './start-at-login.types'

/**
 * The Settings choice of starting the hub with Windows. The hub is in Windows startup only while the user wants it
 * and Word needs the hub; it always starts there in the background, so its window never opens by itself.
 */
export function createStartAtLogin({ file, apply }: StartAtLoginOptions): StartAtLogin {
  let wanted = readChoice(file)
  /** Unknown until the Word status is first read: nothing is applied before. */
  let wordNeeded: boolean | undefined

  const update = () => {
    if (wordNeeded !== undefined) apply(wordNeeded && wanted)
  }

  return {
    get: async () => wanted,
    async set(on) {
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file, JSON.stringify({ startAtLogin: on }))
      wanted = on
      update()
      return wanted
    },
    wordNeedsHub(needed) {
      wordNeeded = needed
      update()
    }
  }
}
