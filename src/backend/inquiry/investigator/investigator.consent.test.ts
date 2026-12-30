import { describe, expect, it } from 'vitest'
import type { ToolLlmPort } from '../../ports/llm'
import type { InquiryThread } from '../conversation/conversation.types'
import { askInvestigator } from './index'

/** A consultation with a pending track change. */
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
  turns: []
}

/** A model that records every call and answers with the given text. */
function modelAnswering(answer: string, webSuggested = false) {
  const calls: { system: string }[] = []
  const llm: ToolLlmPort = {
    structuredCall: async () => {
      throw new Error('structuredCall is not used by the investigator')
    },
    imageSupport: async () => ({ supported: false, model: undefined }),
    callWithTools: async (input) => {
      calls.push(input)
      return {
        answer: input.schema.parse({ answer, ...(webSuggested ? { webSuggested: true } : {}) }),
        toolCalls: []
      }
    }
  }
  return { llm, calls }
}

describe('askInvestigator, consent scope', () => {
  it.each(['¿Puedes consultar la web?', '¿No es redundante según los manuales de escritura?'])(
    'offers web consent immediately for %j',
    async (question) => {
      const { llm, calls } = modelAnswering('No debería llamarse.')

      expect(await askInvestigator(llm, THREAD, question)).toEqual({
        answer: expect.any(String),
        webSuggested: true
      })
      expect(calls).toEqual([])
    }
  )

  it.each([
    'No quiero fuentes externas.',
    '¿Puedes corregir la palabra internet?',
    'Quiero saber si internet lleva mayúscula.',
    'No quiero que busques una segunda opinión en internet.',
    '¿Puedes revisar los manuales de estilo adjuntos?',
    '¿Puedes corregir la frase «busca en internet»?'
  ])('does not offer web consent for the narrowed negative question %j', async (question) => {
    const { llm, calls } = modelAnswering('Respuesta normal.')

    expect(await askInvestigator(llm, THREAD, question)).toEqual({ answer: 'Respuesta normal.' })
    expect(calls).toHaveLength(1)
  })

  it('drops a model webSuggestion when the author refuses the web', async () => {
    const { llm, calls } = modelAnswering('Respuesta normal.', true)

    expect(
      await askInvestigator(llm, THREAD, 'No quiero que busques una segunda opinión en internet.')
    ).toEqual({ answer: 'Respuesta normal.' })
    expect(calls).toHaveLength(1)
  })

  it('offers web consent when a web lookup is requested even if the question mentions text', async () => {
    const { llm, calls } = modelAnswering('No debería llamarse.')

    expect(
      await askInvestigator(llm, THREAD, '¿Puedes buscar en la web si este uso en el texto es correcto?')
    ).toEqual({ answer: expect.any(String), webSuggested: true })
    expect(calls).toEqual([])
  })

  it('tells the model not to suggest the web when the author refuses it', async () => {
    const { llm, calls } = modelAnswering('Respuesta.')

    await askInvestigator(llm, THREAD, '¿Por qué?')

    const system = calls[0]?.system ?? ''
    expect(system).toContain('Si el autor rechaza o prohíbe la web o las fuentes externas')
    expect(system).toContain('no marques `webSuggested: true`')
  })
})
