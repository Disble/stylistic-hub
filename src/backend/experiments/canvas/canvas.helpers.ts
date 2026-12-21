import type { CardContent } from './canvas.types'

/** The tests a card draws from: the one it shows, or each one a conclusion rests on. */
export function testIdsOf(content: CardContent): string[] {
  switch (content.kind) {
    case 'conclusion':
      return content.data.testIds
    case 'replay_plan':
    case 'progress':
    case 'result':
    case 'text_before_now':
      return [content.data.testId]
    case 'requirements':
    case 'choose_one':
    case 'built':
      return []
  }
}

/** The part a "Text before and now" card shows; undefined for any other card. */
export function partOf(content: CardContent): { chunkId: string; part: number } | undefined {
  return content.kind === 'text_before_now'
    ? { chunkId: content.data.chunkId, part: content.data.part }
    : undefined
}
