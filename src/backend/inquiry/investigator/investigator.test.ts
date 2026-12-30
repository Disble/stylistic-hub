import { describe, expect, it } from 'vitest'
import { stepById } from '../../pipeline/pipeline-catalog'
import type { ToolCallInput, ToolLlmPort } from '../../ports/llm'
import type { InquiryThread } from '../conversation/conversation.types'
import { askInvestigator } from './index'

/** A consultation with two completed turns about a pending track change. */
const THREAD: InquiryThread = {
  id: 'thread-1',
  context: {
    card: {
      id: 'card-1',
      type: 'track-change',
      category: 'lexico',
      severity: 'low',
      context: 'Subió para arriba sin mirar.',
      anchor: 'Subió para arriba',
      original: 'Subió para arriba',
      suggestedText: 'Subió',
      justification: 'Pleonasmo.'
    },
    surrounding: { before: 'La puerta se cerró.', after: 'Nadie lo siguió.' }
  },
  turns: [
    { question: '¿Es un error?', answer: 'Es un pleonasmo expresivo.' },
    { question: '¿Y en un diálogo?', answer: 'Ahí puede dar voz al personaje.' }
  ]
}

/** A model that submits `submitted`, checked against the call's schema as the Pi adapter does, recording each call. */
function modelAnswering(submitted: unknown) {
  const calls: ToolCallInput<unknown>[] = []
  const llm: ToolLlmPort = {
    structuredCall: async () => {
      throw new Error('structuredCall is not used by the investigator')
    },
    imageSupport: async () => ({ supported: false, model: undefined }),
    callWithTools: async (input) => {
      calls.push(input as ToolCallInput<unknown>)
      return { answer: input.schema.parse(submitted), toolCalls: [] }
    }
  }
  return { llm, calls }
}

describe('askInvestigator', () => {
  it('answers with one call under the editorial inquiry step, which has a model of its own', async () => {
    const { llm, calls } = modelAnswering({ answer: '  Podés dejarlo.\n' })

    expect(await askInvestigator(llm, THREAD, '¿Qué alternativas hay?')).toBe('Podés dejarlo.')

    expect(calls.map((call) => call.step)).toEqual(['editorial-inquiry'])
    expect(stepById('editorial-inquiry')).toMatchObject({ group: 'on-request', usesModel: true })
  })

  it('sends the fixed context, the completed turns in order and the question, and nothing else', async () => {
    const { llm, calls } = modelAnswering({ answer: 'Sí.' })
    const before = structuredClone(THREAD)

    await askInvestigator(llm, THREAD, '¿Qué alternativas hay?')

    expect(JSON.parse(calls[0]?.prompt ?? '')).toEqual({
      context: THREAD.context,
      turns: THREAD.turns,
      question: '¿Qué alternativas hay?'
    })
    expect(THREAD).toEqual(before)
  })

  it('tells the model to answer in the language of the question, to say it consulted no external sources and to apply nothing', async () => {
    const { llm, calls } = modelAnswering({ answer: 'Sí.' })

    await askInvestigator(llm, THREAD, '¿Por qué?')

    expect(calls[0]?.system).toContain('Responde en el idioma de la pregunta')
    expect(calls[0]?.system).toContain('no se consultaron fuentes externas')
    expect(calls[0]?.system).toContain('no modifica la sugerencia pendiente')
  })

  it.each([{ answer: '' }, { answer: ' \n ' }, {}])('rejects the empty answer %j', async (submitted) => {
    const { llm } = modelAnswering(submitted)

    await expect(askInvestigator(llm, THREAD, '¿Por qué?')).rejects.toThrow()
  })

  it('hands the caller signal to the call and passes its failure on', async () => {
    const { signal } = new AbortController()
    const failure = new Error('The model request failed: 529')
    const seen: (AbortSignal | undefined)[] = []
    const llm: ToolLlmPort = {
      structuredCall: async () => {
        throw new Error('structuredCall is not used by the investigator')
      },
      imageSupport: async () => ({ supported: false, model: undefined }),
      callWithTools: async (input) => {
        seen.push(input.signal)
        throw failure
      }
    }

    await expect(askInvestigator(llm, THREAD, '¿Por qué?', signal)).rejects.toBe(failure)
    expect(seen).toEqual([signal])
  })
})
