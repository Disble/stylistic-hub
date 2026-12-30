import { EMPTY_KEY, MULTILINE_KEY } from './exa-key.constants'

/** Trims a key and rejects blank or multi-line values without repeating the value. */
export function checkKey(key: string): string {
  const trimmed = key.trim()
  if (!trimmed) throw new Error(EMPTY_KEY)
  if (/[\r\n]/.test(trimmed)) throw new Error(MULTILINE_KEY)
  return trimmed
}

/** Reads the key out of the file's JSON; a damaged file or shape means no key. */
export function parseKey(text: string): string | undefined {
  try {
    const parsed: unknown = JSON.parse(text)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return undefined
    const key = (parsed as { key?: unknown }).key
    if (typeof key !== 'string') return undefined
    return checkKey(key)
  } catch {
    return undefined
  }
}
