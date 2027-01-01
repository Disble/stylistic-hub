import { mkdir, readFile, rm } from 'node:fs/promises'
import { dirname } from 'node:path'
import { writeAtomic } from '../updates/state'
import { checkKey, parseKey } from './exa-key.helpers'
import type { ExaKey, ExaKeyOptions } from './exa-key.types'

/**
 * The author's own Exa key for web searches, kept in its own file under the Hub's user data folder.
 * It is plain text in the author's profile, like Pi's `auth.json`; the value never leaves this module.
 */
export function createExaKey({ file }: ExaKeyOptions): ExaKey {
  const read = async (): Promise<string | undefined> => {
    try {
      return parseKey(await readFile(file, 'utf8'))
    } catch {
      return undefined
    }
  }
  return {
    async saved() {
      return (await read()) !== undefined
    },
    async save(key) {
      const value = checkKey(key)
      await mkdir(dirname(file), { recursive: true })
      await writeAtomic(file, `${JSON.stringify({ key: value })}\n`)
    },
    async remove() {
      await rm(file, { force: true })
    }
  }
}
