import type { CardContent } from './canvas.types'

/** The text of a field of a card's data, or undefined when it is not text. */
function textOf(data: Record<string, unknown>, field: string): string | undefined {
  const value = data[field]
  return typeof value === 'string' ? value : undefined
}

/** The tests a card draws from: the one it shows, or each one a conclusion rests on. */
export function testIdsOf({ kind, data }: CardContent): string[] {
  if (kind === 'conclusion')
    return Array.isArray(data.testIds)
      ? data.testIds.filter((id): id is string => typeof id === 'string')
      : []
  if (kind === 'replay_plan' || kind === 'progress' || kind === 'result' || kind === 'text_before_now') {
    const testId = textOf(data, 'testId')
    return testId === undefined ? [] : [testId]
  }
  return []
}

/** The part a "Text before and now" card shows; undefined for any other card. */
export function partOf({ kind, data }: CardContent): { chunkId: string; part: number } | undefined {
  const chunkId = textOf(data, 'chunkId')
  const part = data.part
  return kind === 'text_before_now' && chunkId !== undefined && typeof part === 'number'
    ? { chunkId, part }
    : undefined
}

/** The options of a "Choose one" card's data. */
export function optionsOf(data: Record<string, unknown>): string[] {
  return Array.isArray(data.options)
    ? data.options.filter((option): option is string => typeof option === 'string')
    : []
}
