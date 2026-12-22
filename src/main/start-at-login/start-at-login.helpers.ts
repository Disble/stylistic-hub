import { readFileSync } from 'node:fs'

/** The saved choice, or on when there is none or it cannot be read. */
export function readChoice(file: string): boolean {
  try {
    const saved: unknown = JSON.parse(readFileSync(file, 'utf8'))
    if (typeof saved === 'object' && saved !== null && 'startAtLogin' in saved)
      return saved.startAtLogin !== false
  } catch {
    // No choice saved yet.
  }
  return true
}
