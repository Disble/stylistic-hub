import { describe, expect, it } from 'vitest'
import {
  paragraphName,
  paragraphsOf,
  partsOf,
  producedBy,
  shareOf,
  stepLabel
} from './recorded-parts.helpers'
import { recordedDetail } from './recorded-parts.fixtures'

describe('partsOf', () => {
  it('lists the parts in the order they started, each with its text, steps and suggestions in the model order', () => {
    const [first, second] = partsOf(recordedDetail())

    expect(first).toMatchObject({ label: 'Part 1', chunkId: 'c-1', part: 0 })
    expect(second).toMatchObject({ label: 'Part 2', text: 'A short second part.' })
    expect(first!.spans.map((span) => span.step)).toEqual([
      'load-profile',
      'static-check',
      'correction',
      'save'
    ])
    expect(first!.suggestions.map((suggestion) => suggestion.id)).toEqual(['s-1', 's-2'])
  })

  it('places a suggestion where its anchor stands inside the context it quotes', () => {
    const [first] = partsOf(recordedDetail())

    expect(first!.suggestions[0]).toMatchObject({
      anchor: 'climbed up the hill',
      replacement: 'climbed the hill'
    })
    expect(first!.text.slice(first!.suggestions[0]!.at!.start, first!.suggestions[0]!.at!.end)).toBe(
      'climbed up the hill'
    )
  })

  it('leaves a suggestion unplaced when the recorded text does not hold its context, and keeps a comment a comment', () => {
    const detail = recordedDetail()
    detail.suggestions[0]!.body = { ...detail.suggestions[0]!.body, context: 'A sentence nobody wrote.' }
    detail.suggestions[1]!.body = {
      context: 'At the moment when she reached the door',
      justification: 'No anchor.'
    }
    const [first, second] = partsOf(detail)

    expect(first!.suggestions.map((suggestion) => suggestion.at)).toEqual([null, null])
    expect(second!.suggestions[0]).toMatchObject({ replacement: undefined, reason: 'Check the tone.' })
  })

  it('reads a part with no static check as having no text, and one whose input is not JSON the same', () => {
    const detail = recordedDetail()
    detail.spans = detail.spans.filter((span) => span.step !== 'static-check')
    expect(partsOf(detail)[0]!.text).toBe('')
    detail.spans.push({ ...recordedDetail().spans[1]!, input: 'not json' })
    expect(partsOf(detail)[0]!.text).toBe('')
  })

  it('knows a part only by its suggestions when the record holds none of its steps', () => {
    const detail = recordedDetail()
    detail.spans = []

    expect(partsOf(detail).map((part) => [part.label, part.spans.length])).toEqual([
      ['Part 1', 0],
      ['Part 2', 0]
    ])
  })
})

describe('paragraphsOf', () => {
  it('splits the text where its lines break and sets each suggestion where it stands', () => {
    const paragraphs = paragraphsOf(partsOf(recordedDetail())[0]!)

    expect(paragraphs).toHaveLength(2)
    expect(paragraphs[0]!.map((segment) => segment.kind)).toEqual(['text', 'suggestion', 'text'])
    expect(paragraphs[1]!.map((segment) => segment.kind)).toEqual(['suggestion', 'text'])
  })

  it('drops a suggestion that overlaps one before it', () => {
    const [first] = partsOf(recordedDetail())
    first!.suggestions[1]!.at = { ...first!.suggestions[0]!.at! }

    expect(
      paragraphsOf(first!)
        .flat()
        .filter((segment) => segment.kind === 'suggestion')
    ).toHaveLength(1)
  })
})

describe('paragraphName', () => {
  it('says which paragraph a suggestion is in, by number past the tenth, and nothing for one not placed', () => {
    const [first] = partsOf(recordedDetail())

    expect(paragraphName(first!, first!.suggestions[1]!)).toBe('second paragraph')
    first!.text = `${'x\n'.repeat(10)}${first!.text}`
    first!.suggestions.forEach((suggestion) => {
      suggestion.at = null
    })
    expect(paragraphName(first!, first!.suggestions[0]!)).toBeUndefined()
    const lonely = { ...first!.suggestions[0]!, at: { start: 20, end: 21 }, id: 'late' }
    first!.suggestions = [lonely]
    first!.text = `${'x\n'.repeat(11)}y`
    lonely.at = { start: 22, end: 23 }
    expect(paragraphName(first!, lonely)).toBe('paragraph 12')
  })
})

describe('producedBy and shareOf', () => {
  it('names the step of the request, the quick checks for a static finding, and counts what each made', () => {
    const [first, second] = partsOf(recordedDetail())

    expect(producedBy(first!, first!.suggestions[0]!)).toBe('correction')
    expect(producedBy(second!, second!.suggestions[0]!)).toBe('static-check')
    expect(producedBy(first!, { ...first!.suggestions[0]!, spanId: null })).toBeUndefined()
    expect(shareOf(first!, 'correction')).toBe('2')
    expect(shareOf(first!, 'save')).toBe('0 of the 2; the other 2 came from Correction')
    first!.suggestions[1]!.spanId = null
    expect(shareOf(first!, 'correction')).toBe(
      '1 of the 2; the other 1 came from steps the record does not name'
    )
  })

  it('writes the name the author reads for a step, and the key for one it does not know', () => {
    expect(stepLabel('static-check')).toBe('Quick checks')
    expect(stepLabel('somewhere-else')).toBe('somewhere-else')
  })
})
