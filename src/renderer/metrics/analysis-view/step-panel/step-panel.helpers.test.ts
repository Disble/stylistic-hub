import { describe, expect, it } from 'vitest'
import { analysisDetail } from '../analysis-view.fixtures'
import { stepsOf } from '../analysis-view.helpers'
import { blocksOf, cardOf, fieldsOf, noteOf, resultOf } from './step-panel.helpers'

/** The steps of the invented analysis. */
const STEPS = stepsOf(analysisDetail())

describe('fieldsOf', () => {
  it('writes the speed from the output and the time the call took', () => {
    expect(fieldsOf(STEPS[3]!).find(([label]) => label === 'Speed')?.[1]).toBe('59 tokens per second')
  })

  it('has no speed or first token for a call that took no time', () => {
    const detail = analysisDetail()
    detail.spans[2]!.endedAt = detail.spans[2]!.startedAt
    const labels = fieldsOf(stepsOf(detail)[2]!).map(([label]) => label)
    expect(labels).not.toContain('Speed')
  })

  it('names the prompt version alone when the step is not known', () => {
    const detail = analysisDetail()
    detail.spans[2]!.step = null
    expect(fieldsOf(stepsOf(detail)[2]!).find(([label]) => label === 'Prompt version')?.[1]).toBe('3f1c9a2')
  })
})

describe('the fast tier', () => {
  /** The words of the Fast tier line of the first step with the `id`'s last request changed by `change`. */
  function words(id: string, change: Record<string, unknown>) {
    const detail = analysisDetail()
    detail.spans = detail.spans.map((span) => (span.id === id ? { ...span, ...change } : span))
    return fieldsOf(stepsOf(detail)[3]!).find(([label]) => label === 'Fast tier')?.[1]
  }

  it('says it failed when a request failed at the fast tier and the last was sent without it', () => {
    expect(words('s4', {})).toBe('failed, sent again without it')
  })

  it('says it was used when the last request used it, even after an earlier failure', () => {
    expect(words('s4', { fastTier: true })).toBe('used')
  })

  it('says it was not used when an earlier request that did not fail was followed by one without it', () => {
    expect(words('s4a', { stopReason: 'stop' })).toBe('not used')
  })

  it('says nothing when the record does not say', () => {
    expect(words('s4', { fastTier: null })).toBeUndefined()
  })
})

describe('noteOf', () => {
  it('says a request failed on the fast tier and was sent again, as the mockup words it', () => {
    expect(noteOf(STEPS[3]!)).toBe('The first request failed on the fast tier and was sent again without it.')
  })

  it('gives the error of a request that failed with nothing sent again', () => {
    const detail = analysisDetail()
    detail.spans[2]!.error = 'Rate limited.'
    expect(noteOf(stepsOf(detail)[2]!)).toBe('Rate limited.')
  })

  it('has no note for a request that went well', () => {
    expect(noteOf(STEPS[2]!)).toBeUndefined()
  })
})

describe('blocksOf', () => {
  it('gives a model call its system prompt, the findings of the static check before it, and the text of the part', () => {
    expect(blocksOf(STEPS[2]!, 'input', STEPS).map((block) => [block.title, block.size])).toEqual([
      ['System prompt', '8.9K tokens, read from cache'],
      ['Static check findings', 'from the step before'],
      ['Text of the part', '4.1K tokens']
    ])
  })

  it('writes the findings indented', () => {
    expect(blocksOf(STEPS[2]!, 'input', STEPS)[1]!.text).toBe(
      '[\n  {\n    "rule": "HABER_IMPERSONAL"\n  },\n  {\n    "rule": "REDUNDANCIA"\n  }\n]'
    )
  })

  it('gives no size to the system prompt when nothing was read from cache', () => {
    const detail = analysisDetail()
    detail.spans[2]!.cacheReadTokens = 0
    expect(blocksOf(stepsOf(detail)[2]!, 'input', stepsOf(detail))[0]).toMatchObject({ size: '' })
  })

  it('leaves out the findings when no static check of the same part recorded an output', () => {
    const detail = analysisDetail()
    detail.spans[1]!.output = null
    const steps = stepsOf(detail)
    expect(blocksOf(steps[2]!, 'input', steps).map((block) => block.title)).toEqual([
      'System prompt',
      'Text of the part'
    ])
    expect(blocksOf(STEPS[5]!, 'input', STEPS)).toEqual([])
  })

  it('gives a local step its input as it was recorded, without a size', () => {
    expect(blocksOf(STEPS[0]!, 'input', STEPS)).toEqual([
      { title: 'Input', size: '', text: '{"documentKey":"7f3a91c2d0"}' }
    ])
  })

  it('gives a static check the text of the part it received', () => {
    expect(blocksOf(STEPS[1]!, 'input', STEPS)).toEqual([
      { title: 'Text of the part', size: '', text: 'Habían muchas razones para quedarse.' }
    ])
  })

  it('gives the static check its input as recorded when it is not the request it was given', () => {
    const detail = analysisDetail()
    detail.spans[1]!.input = 'not json'
    const steps = stepsOf(detail)
    expect(blocksOf(steps[1]!, 'input', steps)[0]).toMatchObject({
      title: 'Text of the part',
      text: 'not json'
    })
  })

  it('calls what a model call returned its answer, and what a local step returned its output', () => {
    expect(blocksOf(STEPS[2]!, 'output', STEPS).map((block) => block.title)).toEqual(['Answer'])
    expect(blocksOf(STEPS[0]!, 'output', STEPS).map((block) => block.title)).toEqual(['Output'])
  })
})

describe('resultOf', () => {
  it('counts the findings of a static check and the suggestions a save stored', () => {
    expect(resultOf(STEPS[1]!)).toBe('2 findings passed to the corrector')
    expect(resultOf(STEPS[4]!)).toBe('3 suggestions stored')
  })

  it('writes one in the singular', () => {
    const detail = analysisDetail()
    detail.spans[1]!.output = '[{}]'
    detail.spans[5]!.output = '{"suggestions":[{}]}'
    const steps = stepsOf(detail)
    expect(resultOf(steps[1]!)).toBe('1 finding passed to the corrector')
    expect(resultOf(steps[4]!)).toBe('1 suggestion stored')
  })

  it('says the profile was read when the step returned one', () => {
    expect(resultOf(STEPS[0]!)).toBe('Profile read')
  })

  it('has nothing to say when the output is not what the step records, or there is none', () => {
    const detail = analysisDetail()
    detail.spans[0]!.output = '""'
    detail.spans[1]!.output = 'not json'
    detail.spans[5]!.output = null
    const steps = stepsOf(detail)
    expect([resultOf(steps[0]!), resultOf(steps[1]!), resultOf(steps[4]!)]).toEqual([
      undefined,
      undefined,
      undefined
    ])
    expect(resultOf(STEPS[2]!)).toBeUndefined()
  })
})

describe('cardOf', () => {
  it('reads a replacement as the original, the new text and the reason', () => {
    const [first] = analysisDetail().suggestions
    expect(cardOf(first!)).toMatchObject({
      kind: 'Error',
      state: { text: 'Accepted' },
      from: 'Habían muchas razones',
      to: 'Había muchas razones',
      why: 'Haber impersonal va en singular.'
    })
  })

  it('reads a comment as its reason alone', () => {
    const card = cardOf(analysisDetail().suggestions[3]!)
    expect(card.from).toBeUndefined()
    expect(card.to).toBeUndefined()
    expect(card.why).toBe('Revisar el registro de este párrafo.')
  })

  it('has no reason when the body gives none', () => {
    const suggestion = { ...analysisDetail().suggestions[3]!, body: {} }
    expect(cardOf(suggestion).why).toBeUndefined()
  })
})
