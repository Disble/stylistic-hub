import type { Expected } from './corpus-report.types.js'

/** One line of corpus/gold.jsonl, checked, so a malformed case names its line instead of crashing later. */
export function parseCase(line: string, number: number): { text: string; expect: Expected[] } {
  const value: unknown = JSON.parse(line)
  const valid =
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { text?: unknown }).text === 'string' &&
    Array.isArray((value as { expect?: unknown }).expect) &&
    (value as { expect: unknown[] }).expect.every(
      (e) =>
        typeof e === 'object' &&
        e !== null &&
        typeof (e as { rule?: unknown }).rule === 'string' &&
        typeof (e as { text?: unknown }).text === 'string'
    )
  if (!valid)
    throw new Error(
      `corpus/gold.jsonl line ${number}: expected { "text": string, "expect": [{ "rule", "text" }] }`
    )
  return value as { text: string; expect: Expected[] }
}
