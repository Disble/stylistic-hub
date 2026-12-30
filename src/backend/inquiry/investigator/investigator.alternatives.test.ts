import { describe, expect, it } from 'vitest'
import type { ToolCallInput, ToolLlmPort } from '../../ports/llm'
import type { InquiryThread } from '../conversation/conversation.types'
import { askInvestigator } from './index'

/** A consultation about a pending track change with the original and suggested text. */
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

/** A consultation about a comment-only card, with no suggested text. */
const COMMENT_THREAD: InquiryThread = {
  ...THREAD,
  context: {
    ...THREAD.context,
    card: {
      id: 'card-2',
      type: 'comment-only',
      category: 'estilo',
      context: 'Una frase cualquiera.',
      anchor: 'cualquiera',
      original: 'cualquiera',
      justification: 'Comentario.'
    }
  }
}

/** A model that submits `submitted`, checked against the call's schema, recording each call. */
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

/** One option of the reply. */
const option = (intent: string, text: string) => ({ intent, text })

describe('askInvestigator, structured alternatives', () => {
  it('explains and accepts alternatives only with the flag and cleans them into the reply', async () => {
    const alternatives = {
      title: 'Opciones',
      options: [option('Más breve.', 'Subió de golpe.')]
    }
    const withFlag = modelAnswering({ answer: 'Puedes acortarlo.', alternatives })

    const result = await askInvestigator(withFlag.llm, THREAD, '¿Alternativas?', undefined, [], false, {
      alternatives: true
    })

    expect(result).toEqual({ answer: 'Puedes acortarlo.', alternatives })
    expect(withFlag.calls[0]?.system).toContain('`alternatives`')
    expect(withFlag.calls[0]?.system).toContain('una a tres')
    expect(withFlag.calls[0]?.system).toContain('`intent`')
    expect(withFlag.calls[0]?.system).toContain('`text`')
    expect(withFlag.calls[0]?.system).toContain('No repitas')
    expect(withFlag.calls[0]?.system).toContain(
      'El `title`, los `intent` y los `text` no llevan marcas `[n]`; las citas van en `answer`.'
    )

    const withoutFlag = modelAnswering({ answer: 'Puedes acortarlo.', alternatives })

    expect(await askInvestigator(withoutFlag.llm, THREAD, '¿Alternativas?')).toEqual({
      answer: 'Puedes acortarlo.'
    })
    expect(withoutFlag.calls[0]?.system).not.toContain('`alternatives`')
    expect(withoutFlag.calls[0]?.system).not.toContain('`intent`')
  })

  it('accepts bad options in the model schema and keeps only 2,000-character options', async () => {
    const kept = 'a'.repeat(2000)
    const { llm, calls } = modelAnswering({
      answer: 'Opciones.',
      alternatives: {
        title: 'Opciones',
        options: [option('Larga.', kept), option('Demasiado larga.', 'b'.repeat(2001))]
      }
    })

    expect(
      await askInvestigator(llm, THREAD, '¿Alternativas?', undefined, [], false, { alternatives: true })
    ).toEqual({
      answer: 'Opciones.',
      alternatives: { title: 'Opciones', options: [option('Larga.', kept)] }
    })
    expect(
      calls[0]?.schema.safeParse({ answer: 'Sí.', alternatives: { title: 'T', options: [] } }).success
    ).toBe(true)
  })

  it('drops blank, original and suggested options and omits the field when none are left', async () => {
    const { llm } = modelAnswering({
      answer: 'Sin opciones válidas.',
      alternatives: {
        title: 'Opciones',
        options: [
          option('Vacía.', '  \n '),
          option('Igual al original.', 'Subió para arriba'),
          option('Igual a la sugerencia.', 'Subió')
        ]
      }
    })

    expect(
      await askInvestigator(llm, THREAD, '¿Alternativas?', undefined, [], false, { alternatives: true })
    ).toEqual({ answer: 'Sin opciones válidas.' })
  })

  it.each([
    ['one', 1],
    ['three', 3],
    ['four', 4]
  ])('keeps %s option(s) up to the third', async (_label, count) => {
    const options = Array.from({ length: count }, (_, index) =>
      option(`Opción ${index + 1}.`, `Texto ${index + 1}.`)
    )
    const { llm } = modelAnswering({
      answer: 'Opciones.',
      alternatives: { title: 'Opciones', options }
    })

    const result = await askInvestigator(llm, THREAD, '¿Alternativas?', undefined, [], false, {
      alternatives: true
    })

    expect(result.alternatives?.options).toEqual(options.slice(0, 3))
  })

  it('drops repeated options keeping the first and stops at the third distinct option', async () => {
    const { llm } = modelAnswering({
      answer: 'Con opciones.',
      alternatives: {
        title: 'Opciones',
        options: [
          option('Primera.', 'Subió en silencio.'),
          option('Repetida.', 'Subió en silencio.'),
          option('Segunda.', 'Ascendió sin ruido.'),
          option('Tercera.', 'Trepó callando.'),
          option('Cuarta.', 'Se elevó mudo.')
        ]
      }
    })

    expect(
      await askInvestigator(llm, THREAD, '¿Alternativas?', undefined, [], false, { alternatives: true })
    ).toEqual({
      answer: 'Con opciones.',
      alternatives: {
        title: 'Opciones',
        options: [
          option('Primera.', 'Subió en silencio.'),
          option('Segunda.', 'Ascendió sin ruido.'),
          option('Tercera.', 'Trepó callando.')
        ]
      }
    })
  })

  it('cleans options of a comment-only card without comparing a missing suggested text', async () => {
    const { llm } = modelAnswering({
      answer: 'Opciones.',
      alternatives: {
        title: 'Opciones',
        options: [option('Igual al original.', 'cualquiera'), option('Válida.', 'Una frase distinta.')]
      }
    })

    expect(
      await askInvestigator(llm, COMMENT_THREAD, '¿Alternativas?', undefined, [], false, {
        alternatives: true
      })
    ).toEqual({
      answer: 'Opciones.',
      alternatives: { title: 'Opciones', options: [option('Válida.', 'Una frase distinta.')] }
    })
  })

  it('fills a blank title and intent with their defaults after trimming', async () => {
    const { llm } = modelAnswering({
      answer: 'Opciones.',
      alternatives: {
        title: '  ',
        options: [option(' \n ', 'Otra redacción completa.')]
      }
    })

    expect(
      await askInvestigator(llm, THREAD, '¿Alternativas?', undefined, [], false, { alternatives: true })
    ).toEqual({
      answer: 'Opciones.',
      alternatives: {
        title: 'Alternativas',
        options: [option('Otra redacción.', 'Otra redacción completa.')]
      }
    })
  })

  it('drops options equal to the anchor and compares trimmed texts on both sides', async () => {
    const withoutOriginal: InquiryThread = {
      ...COMMENT_THREAD,
      context: {
        ...COMMENT_THREAD.context,
        card: {
          id: 'card-3',
          type: 'comment-only',
          category: 'estilo',
          context: 'Una frase cualquiera.',
          anchor: 'cualquiera',
          justification: 'Comentario.'
        }
      }
    }
    const { llm } = modelAnswering({
      answer: 'Opciones.',
      alternatives: {
        title: 'Opciones',
        options: [option('Igual al ancla.', ' cualquiera '), option('Válida.', 'Otra frase distinta.')]
      }
    })
    const spaced: InquiryThread = {
      ...THREAD,
      context: {
        ...THREAD.context,
        card: {
          ...THREAD.context.card,
          original: ' Subió para arriba ',
          suggestedText: '\nSubió\n',
          anchor: '\tSubió para arriba\t'
        }
      }
    }

    expect(
      await askInvestigator(llm, withoutOriginal, '¿Alternativas?', undefined, [], false, {
        alternatives: true
      })
    ).toEqual({
      answer: 'Opciones.',
      alternatives: { title: 'Opciones', options: [option('Válida.', 'Otra frase distinta.')] }
    })

    const trimmed = modelAnswering({
      answer: 'Opciones.',
      alternatives: {
        title: 'Opciones',
        options: [
          option('Igual al original.', ' Subió para arriba '),
          option('Igual al sugerido.', 'Subió'),
          option('Igual al ancla.', 'Subió para arriba')
        ]
      }
    })
    expect(
      await askInvestigator(trimmed.llm, spaced, '¿Alternativas?', undefined, [], false, {
        alternatives: true
      })
    ).toEqual({ answer: 'Opciones.' })
  })

  it('omits alternatives when the model offers none even with the flag', async () => {
    const { llm } = modelAnswering({ answer: 'No hace falta cambiar.' })

    expect(
      await askInvestigator(llm, THREAD, '¿Por qué?', undefined, [], false, { alternatives: true })
    ).toEqual({ answer: 'No hace falta cambiar.' })
  })

  it('keeps an option equal to the anchor when the shown original differs', async () => {
    const thread: InquiryThread = {
      ...THREAD,
      context: {
        ...THREAD.context,
        card: { ...THREAD.context.card, original: 'el  Sol', anchor: 'el Sol' }
      }
    }
    const { llm } = modelAnswering({
      answer: 'Opciones.',
      alternatives: {
        title: 'Opciones',
        options: [option('Igual al ancla.', 'el Sol'), option('Igual al original.', 'el  Sol')]
      }
    })

    expect(
      await askInvestigator(llm, thread, '¿Alternativas?', undefined, [], false, { alternatives: true })
    ).toEqual({
      answer: 'Opciones.',
      alternatives: { title: 'Opciones', options: [option('Igual al ancla.', 'el Sol')] }
    })
  })

  it('never carries alternatives in the early web-consent reply', async () => {
    const { llm, calls } = modelAnswering({ answer: 'No debería llamarse.' })

    const result = await askInvestigator(
      llm,
      THREAD,
      'quiero una segunda opinión de internet',
      undefined,
      [],
      false,
      { alternatives: true }
    )

    expect(result).toEqual({ answer: expect.any(String), webSuggested: true })
    expect(result).not.toHaveProperty('alternatives')
    expect(calls).toEqual([])
  })

  it('carries options of past turns in the prompt and leaves turns without them unchanged', async () => {
    const alternatives = { title: 'Opciones', options: [option('Más breve.', 'Subió.')] }
    const { llm, calls } = modelAnswering({ answer: 'Sí.' })
    const thread: InquiryThread = {
      ...THREAD,
      turns: [
        { question: '¿Alternativas?', answer: 'Aquí tienes.', alternatives },
        { question: '¿Y ahora?', answer: 'Lo dejo así.' }
      ]
    }

    await askInvestigator(llm, thread, '¿Cuál es la segunda?')

    const prompt = JSON.parse(calls[0]?.prompt ?? '') as { turns: Record<string, unknown>[] }
    expect(prompt.turns).toEqual([
      { question: '¿Alternativas?', answer: 'Aquí tienes.', alternatives },
      { question: '¿Y ahora?', answer: 'Lo dejo así.' }
    ])
  })
})
