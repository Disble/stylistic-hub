import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { LlmTool, StructuredCallInput, ToolCallInput, ToolLlmPort } from '../../ports/llm'
import type { SpecialistSource } from '../../ports/research'
import type { InquiryThread } from '../conversation/conversation.types'
import { createResearchTools } from '../sources'
import { askInvestigator } from './index'

/** A consultation with one completed turn about a pending track change. */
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
  turns: [{ question: '¿Es un error?', answer: 'Es un pleonasmo expresivo.' }]
}

/** A model with the tool capability that records each call it receives. */
function toolModel() {
  const structured: StructuredCallInput<unknown>[] = []
  const toolCalls: ToolCallInput<unknown>[] = []
  const llm: ToolLlmPort = {
    structuredCall: async (input) => {
      structured.push(input as StructuredCallInput<unknown>)
      return input.schema.parse({ answer: 'Respuesta sin herramientas.' })
    },
    imageSupport: async () => ({ supported: false, model: undefined }),
    callWithTools: async (input) => {
      toolCalls.push(input as ToolCallInput<unknown>)
      return { answer: input.schema.parse({ answer: 'Respuesta con herramientas.' }), toolCalls: [] }
    }
  }
  return { llm, structured, toolCalls }
}

describe('askInvestigator, tools', () => {
  it('uses the tool capability with an empty tool list and returns its answer', async () => {
    const { llm, structured, toolCalls } = toolModel()

    expect(await askInvestigator(llm, THREAD, '¿Qué alternativas hay?')).toEqual({
      answer: 'Respuesta con herramientas.'
    })

    expect(structured).toHaveLength(0)
    expect(toolCalls).toHaveLength(1)
    expect(toolCalls[0]).toMatchObject({
      step: 'editorial-inquiry',
      system: expect.stringContaining('consulta la RAE'),
      tools: []
    })
    expect(JSON.parse(toolCalls[0]?.prompt ?? '')).toEqual({
      context: THREAD.context,
      turns: THREAD.turns,
      question: '¿Qué alternativas hay?'
    })
  })

  it('tells the model to consult the GTG and follow the nextLookup of a supporting entry', async () => {
    const { llm, toolCalls } = toolModel()

    await askInvestigator(llm, THREAD, '¿Por qué?')

    const system = toolCalls[0]?.system ?? ''
    expect(system).toContain('términos gramaticales')
    expect(system).toContain('search_rae')
    expect(system).toContain('nextLookup')
    expect(system).toContain('No digas que la RAE carece de un término tras revisar solo una sección')
    expect(system).toContain('sin mencionar sesiones, herramientas ni entradas que no se devolvieron')
  })

  it('hands the caller tools and the signal to the tool capability', async () => {
    const { llm, toolCalls } = toolModel()
    const { signal } = new AbortController()
    const tool: LlmTool = {
      name: 'lookup',
      description: 'Looks a term up.',
      input: z.object({ term: z.string() }),
      run: vi.fn(async () => 'ok')
    }

    expect(await askInvestigator(llm, THREAD, '¿Por qué?', signal, [tool])).toEqual({
      answer: 'Respuesta con herramientas.'
    })

    expect(toolCalls[0]?.tools).toEqual([tool])
    expect(toolCalls[0]?.signal).toBe(signal)
  })

  it('runs the specialist tools, numbers the source and reports the activity of the turn', async () => {
    const source: SpecialistSource = {
      search: async () => ({ outcome: 'not_found' }),
      entry: async () => ({
        outcome: 'found',
        entries: [
          {
            title: 'tilde',
            url: 'https://www.rae.es/dpd/tilde',
            text: 'La tilde permite distinguir usos.',
            consultedAt: '10/03/2026'
          }
        ]
      })
    }
    const tools = createResearchTools(source)
    const toolCalls: ToolCallInput<unknown>[] = []
    const llm: ToolLlmPort = {
      structuredCall: async () => {
        throw new Error('structuredCall is not used by the investigator')
      },
      imageSupport: async () => ({ supported: false, model: undefined }),
      callWithTools: async (input) => {
        toolCalls.push(input as ToolCallInput<unknown>)
        const tool = input.tools.find((candidate) => candidate.name === 'read_rae_entry')
        if (!tool) throw new Error('Expected the read-entry tool.')
        const output = await tool.run({ query: 'tilde' }, input.signal)
        return {
          answer: input.schema.parse({ answer: 'Según el DPD, tilde [1].' }),
          toolCalls: [
            {
              name: tool.name,
              input: { query: 'tilde' },
              outcome: 'ok',
              output,
              durationMs: 7
            }
          ]
        }
      }
    }

    expect(await askInvestigator(llm, THREAD, '¿Lleva tilde?', undefined, tools)).toEqual({
      answer: 'Según el DPD, tilde [1].',
      sources: [
        {
          number: 1,
          title: 'tilde',
          url: 'https://www.rae.es/dpd/tilde',
          kind: 'specialist',
          consultedAt: '10/03/2026',
          excerpt: 'La tilde permite distinguir usos.'
        }
      ],
      activity: [{ tool: 'read_rae_entry', query: 'tilde', outcome: 'ok', durationMs: 7 }]
    })
    expect(toolCalls[0]?.tools).toEqual(tools)
  })
})
