import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SqliteAnalysisRepository } from '../../adapters/sqlite/analysis-repository'
import { openDatabase } from '../../adapters/sqlite/database'
import { SqliteDocumentRepository } from '../../adapters/sqlite/document-repository'
import type { LlmPort, LlmProgress, StructuredCallInput } from '../../ports/llm'
import type { Step, WorkflowBody } from '../../ports/workflow-engine'
import { PIPELINE_STEP, stepById } from '../../pipeline/pipeline-catalog'
import { INITIAL_STYLE_PROFILE } from '../../profile/document-context'
import { createProfileUpdater } from '../../profile/profile-updater'
import {
  ANALYSIS_WORKFLOW,
  analysisWorkflow,
  analyzePartWorkflow,
  PART_WORKFLOW,
  PROFILE_WORKFLOW,
  updateProfileWorkflow,
  type AnalysisInput
} from './index'
import type { Analysis } from '../analysis'
import { messageOf } from '../errors'
import { DOCUMENT_PROFILE_AGENT_INSTRUCTIONS } from '../prompts/document-profile-agent.prompt'
import { STYLISTIC_AGENT_INSTRUCTIONS } from '../prompts/stylistic-agent.prompt'
import { updateDocumentStyleProfileResultSchema } from '../schemas'

/** A document key as the add-in generates it. */
const DOC = '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b'

/** What the correction model answers for a part: a replacement, one that is really a comment, one unplaceable. */
function correctionFor(prompt: string) {
  const text = prompt.includes('Ayer fuistes al mercado.') ? 'Ayer fuistes al mercado.' : 'Otro texto.'
  return {
    suggestions: [
      {
        type: 'track-change',
        context: text,
        anchor: text.split(' ')[1],
        suggestedText: 'fuiste',
        justification: 'Segunda persona del pretérito sin -s.',
        category: 'gramatica',
        severity: 'high'
      },
      {
        type: 'track-change',
        context: 'al mercado.',
        anchor: 'mercado',
        suggestedText: 'mercado',
        justification: 'Sin cambio.',
        category: 'estilo',
        severity: 'low'
      },
      {
        type: 'comment-only',
        context: 'al mercado.',
        anchor: 'la plaza',
        justification: 'El anchor no está en el contexto.',
        category: 'estilo',
        severity: 'low'
      }
    ],
    cleanPatterns: ['tildes diacríticas'],
    conventions: ['Cita con comillas angulares «»']
  }
}

/** Fresh folder for each test's database file. */
let dir: string
/** This test's database. */
let db: DatabaseSync

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-analysis-wf-'))
  db = openDatabase(join(dir, 'stylistic.db'))
})

afterEach(() => {
  db.close()
  rmSync(dir, { recursive: true, force: true })
})

/**
 * The analysis workflows over real repositories, run by an inline engine: steps run at once and
 * a child runs its body in place, a throw becoming a failed result as the engine reports it. `fail` makes a correction call throw for prompts containing it.
 */
function setup({
  instructions,
  profile = INITIAL_STYLE_PROFILE,
  fail,
  failProfile = false,
  profileAnswer = '# Perfil actualizado',
  progress = [],
  replayed = {}
}: {
  instructions?: string
  profile?: string
  fail?: string
  failProfile?: boolean
  profileAnswer?: string
  /** What the model reports while it answers each correction call. */
  progress?: LlmProgress[]
  /** Step outputs OpenWorkflow returns from its store instead of running the step. */
  replayed?: Record<string, unknown>
} = {}) {
  const documents = new SqliteDocumentRepository(db)
  documents.resolve({ documentKey: DOC })
  if (profile !== INITIAL_STYLE_PROFILE) documents.updateStyleProfile(DOC, profile)
  const analyses = new SqliteAnalysisRepository(db)
  const steps: string[] = []
  const calls: StructuredCallInput<unknown>[] = []
  /** The analysis as the API would read it each time the model starts or reports, and when the profile call starts. */
  const seen: Analysis['progress'][] = []
  let atProfile: Analysis | undefined
  const structuredCall = async (input: StructuredCallInput<unknown>): Promise<unknown> => {
    calls.push(input)
    if (input.schema === updateDocumentStyleProfileResultSchema) {
      atProfile = analyses.get('a1')
      if (failProfile) throw new Error('The model request failed: 529 overloaded')
      return { profileMarkdown: profileAnswer, changeSummary: 'Añadido un patrón.' }
    }
    seen.push(analyses.get('a1')?.progress)
    for (const event of progress) {
      input.onProgress?.(event)
      seen.push(analyses.get('a1')?.progress)
    }
    if (fail && input.prompt.includes(fail)) throw new Error('The model request failed: 400 bad request')
    return input.schema.parse(correctionFor(input.prompt))
  }
  const deps = {
    llm: { structuredCall } as LlmPort,
    documents,
    analyses,
    profile: createProfileUpdater(documents),
    correctionInstructions: async () => instructions
  }
  const bodies: Record<string, WorkflowBody> = {
    [ANALYSIS_WORKFLOW]: analysisWorkflow(deps),
    [PART_WORKFLOW]: analyzePartWorkflow(deps),
    [PROFILE_WORKFLOW]: updateProfileWorkflow(deps)
  }
  const step: Step = {
    run: async (name, fn) => {
      steps.push(name)
      return name in replayed ? (replayed[name] as never) : fn()
    },
    child: async (workflow, input, name) => {
      try {
        return { ok: true, value: (await bodies[workflow]?.(input, step, { id: name })) as never }
      } catch (error) {
        return { ok: false, error: messageOf(error) }
      }
    }
  }
  /** Creates the analysis as the API does and runs it to the end. */
  const run = async (chunks: AnalysisInput['chunks'], genre: AnalysisInput['genre'] = 'general') => {
    analyses.create({
      id: 'a1',
      documentId: DOC,
      chunks: chunks.map((c) => ({ id: c.id, parts: c.parts.length }))
    })
    await bodies[ANALYSIS_WORKFLOW]?.({ analysisId: 'a1', documentId: DOC, genre, chunks }, step, {
      id: 'run'
    })
    return analyses.get('a1')
  }
  return { run, steps, calls, documents, analyses, bodies, step, seen, profileSeen: () => atProfile }
}

describe('analysis workflows', () => {
  it('corrects each part, keeps only placeable suggestions, and completes the analysis', async () => {
    const { run, steps } = setup()

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(analysis?.status).toBe('completed')
    const chunk = analysis?.chunks[0]
    expect(chunk?.status).toBe('completed')
    expect(chunk?.dropped).toBe(1)
    expect(chunk?.suggestions).toEqual([
      expect.objectContaining({ type: 'track-change', anchor: 'fuistes', suggestedText: 'fuiste' }),
      expect.objectContaining({ type: 'comment-only', anchor: 'mercado' })
    ])
    expect(chunk?.suggestions[1]).not.toHaveProperty('suggestedText')
    expect(steps).toEqual([
      'start',
      'load-profile',
      'preference-guided-correction',
      'correct-text',
      'save',
      'finish',
      'update-profile'
    ])
  })

  it('settles the analysis before it updates the profile, which then reports its outcome', async () => {
    const { run, profileSeen } = setup()

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(profileSeen()).toMatchObject({ status: 'completed', profile: 'pending' })
    expect(profileSeen()?.finishedAt).toBeDefined()
    expect(analysis).toMatchObject({ status: 'completed', profile: 'updated' })
  })

  it('settles a partial analysis before the profile update too', async () => {
    const { run, profileSeen } = setup({ fail: 'Otro texto.' })

    await run([
      { id: '0', parts: ['Ayer fuistes al mercado.'] },
      { id: '1', parts: ['Otro texto.'] }
    ])

    expect(profileSeen()).toMatchObject({ status: 'partial', profile: 'pending' })
  })

  it('reports where each pass is as the model works, and nothing once the analysis settles', async () => {
    const { run, seen } = setup({
      instructions: 'Prefiero comillas angulares.',
      progress: [
        { type: 'thinking-start' },
        { type: 'thinking-delta', text: 'hm' },
        { type: 'writing' },
        { type: 'checking' }
      ]
    })

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    const pass = (name: 'instructions' | 'correction') => (section: 'reading' | 'writing' | 'checking') => ({
      pass: name,
      section
    })
    const [first, second] = [pass('instructions'), pass('correction')]
    // Reading when the call starts, since some providers send no thinking events.
    expect(seen).toEqual([
      first('reading'),
      first('reading'),
      first('reading'),
      first('writing'),
      first('checking'),
      second('reading'),
      second('reading'),
      second('reading'),
      second('writing'),
      second('checking')
    ])
    expect(analysis?.progress).toBeNull()
  })

  it('records progress only when the section changes, not on every thinking delta', async () => {
    const deltas: LlmProgress[] = Array.from({ length: 50 }, () => ({ type: 'thinking-delta', text: 'hm' }))
    const { run, analyses } = setup({
      progress: [{ type: 'thinking-start' }, ...deltas, { type: 'writing' }]
    })
    const setProgress = vi.spyOn(analyses, 'setProgress')

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(setProgress.mock.calls.map(([, , , progress]) => progress.section)).toEqual(['reading', 'writing'])
  })

  it('reports reading as soon as a call starts, with a provider that sends no events', async () => {
    const { run, seen } = setup()

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(seen).toEqual([{ pass: 'correction', section: 'reading' }])
  })

  it('forgets the progress of a part that failed', async () => {
    const { run, analyses } = setup({ fail: 'Ayer' })

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(analysis?.status).toBe('failed')
    expect(analyses.get('a1')?.progress).toBeNull()
  })

  it('updates the profile once for the whole analysis, from every part', async () => {
    const { run, calls, documents } = setup()

    const analysis = await run([
      { id: '0', parts: ['Ayer fuistes al mercado.', 'Otro texto.'] },
      { id: '1', parts: ['Otro texto.'] }
    ])

    const updates = calls.filter((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)
    expect(updates).toHaveLength(1)
    expect(updates[0]?.prompt).toContain('"anchor": "fuistes"')
    expect(updates[0]?.prompt).toContain('"anchor": "texto."')
    expect(analysis?.profile).toBe('updated')
    expect(documents.get(DOC)?.profileMarkdown).toBe('# Perfil actualizado')
  })

  it('asks each model call under the pipeline step it belongs to, and only under a step that uses a model', async () => {
    const { run, calls } = setup({ instructions: 'Prefiero comillas angulares.' })

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(calls.map((call) => call.step)).toEqual([
      PIPELINE_STEP.instructions,
      PIPELINE_STEP.correction,
      PIPELINE_STEP.profileUpdate
    ])
    for (const call of calls) expect(stepById(call.step ?? '')?.usesModel).toBe(true)
  })

  it('records a failed part on its chunk with the provider message and keeps the others', async () => {
    const { run } = setup({ fail: 'Otro texto.' })

    const analysis = await run([
      { id: '0', parts: ['Ayer fuistes al mercado.'] },
      { id: '1', parts: ['Otro texto.'] }
    ])

    expect(analysis?.status).toBe('partial')
    expect(analysis?.chunks.map((c) => [c.id, c.status])).toEqual([
      ['0', 'completed'],
      ['1', 'failed']
    ])
    expect(analysis?.chunks[1]?.error).toBe('The model request failed: 400 bad request')
    expect(analysis?.profile).toBe('updated')
  })

  it('fails the analysis when every part fails, and leaves the profile alone', async () => {
    const { run, calls } = setup({ fail: 'Ayer' })

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(analysis?.status).toBe('failed')
    expect(analysis?.profile).toBe('unchanged')
    expect(calls.some((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)).toBe(false)
  })

  it('keeps the suggestions when only the profile update fails', async () => {
    const { run } = setup({ failProfile: true })

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(analysis?.status).toBe('completed')
    expect(analysis?.profile).toBe('failed')
    expect(analysis?.chunks[0]?.suggestions).toHaveLength(2)
  })

  it('marks the profile unchanged when the model gives it back as it was', async () => {
    const { run, documents } = setup({ profileAnswer: INITIAL_STYLE_PROFILE })

    const analysis = await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(analysis?.profile).toBe('unchanged')
    expect(documents.get(DOC)?.profileUpdatedAt).toBeNull()
  })

  it.each([
    ['canceled', true],
    ['gone', false]
  ])('learns nothing for an analysis that is %s', async (_case, exists) => {
    const { analyses, bodies, step, calls } = setup()
    if (exists) {
      analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: '0', parts: 1 }] })
      analyses.cancel('a1')
    }
    const learn = { analysisId: 'a1', documentId: DOC, suggestions: [], cleanPatterns: ['tildes'] }

    await bodies[PROFILE_WORKFLOW]?.(learn, step, { id: 'profile' })

    expect(calls).toEqual([])
  })

  it('runs no part and changes no profile once the analysis is canceled', async () => {
    const { analyses, calls, documents } = setup()
    analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: '0', parts: 1 }] })
    analyses.cancel('a1')
    const part = analyzePartWorkflow({
      llm: { structuredCall: async () => ({}) } as unknown as LlmPort,
      documents,
      analyses,
      profile: createProfileUpdater(documents),
      correctionInstructions: async () => undefined
    })
    const inline: Step = {
      run: async (_name, fn) => fn(),
      child: async () => ({ ok: true, value: undefined as never })
    }

    const output = await part(
      { analysisId: 'a1', documentId: DOC, genre: 'general', chunkId: '0', part: 0, text: 'Texto.' },
      inline,
      { id: 'child' }
    )

    expect(output).toBeNull()
    expect(calls).toHaveLength(0)
    expect(analyses.get('a1')?.status).toBe('canceled')
  })

  it('changes nothing when OpenWorkflow replays a part whose save committed but was not recorded', async () => {
    const { analyses, bodies } = setup()
    analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: '0', parts: 2 }] })
    const outputs: unknown[] = []
    // The process dies after `save` commits and before OpenWorkflow records it, so the step runs again.
    const replaying: Step = {
      run: async (name, fn) => {
        if (name === 'save') outputs.push(await fn())
        const output = await fn()
        if (name === 'save') outputs.push(output)
        return output
      },
      child: async () => ({ ok: true, value: undefined as never })
    }
    const input = { analysisId: 'a1', documentId: DOC, genre: 'general', chunkId: '0', part: 0 }

    await bodies[PART_WORKFLOW]?.({ ...input, text: 'Ayer fuistes al mercado.' }, replaying, { id: 'p' })

    expect(outputs).toHaveLength(2)
    expect(outputs[1]).toEqual(outputs[0])
    const chunk = analyses.get('a1')?.chunks[0]
    expect(chunk).toMatchObject({ status: 'running', dropped: 1 })
    expect(chunk?.suggestions).toHaveLength(2)
    expect(db.prepare('SELECT parts_done FROM analysis_chunk').get()).toEqual({ parts_done: 1 })
    expect(db.prepare('SELECT count(*) AS n FROM suggestion').get()).toEqual({ n: 2 })
  })

  it('corrects with the stylistic agent at temperature 0 and the document profile in the prompt', async () => {
    const { run, calls } = setup()

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(calls[0]).toMatchObject({ system: STYLISTIC_AGENT_INSTRUCTIONS, temperature: 0 })
    expect(calls[0]?.prompt).toContain('Ayer fuistes al mercado.')
    expect(calls[0]?.prompt).toContain('PATRONES VIVOS')
    expect(calls[0]?.prompt).not.toContain('<correccion-previa>')
  })

  it('runs a preference pass first when the user has correction instructions', async () => {
    const { run, calls } = setup({ instructions: 'Prefiero comillas angulares.' })

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(calls[0]?.prompt).toContain('Prefiero comillas angulares.')
    expect(calls[1]?.prompt).toContain('<correccion-previa>')
  })

  it("gives the integrated correction the user's preferences too, not only the preference pass", async () => {
    const { run, calls } = setup({ instructions: 'Prefiero comillas angulares.' })

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(calls[1]?.prompt).toContain('<preferencias-usuario>')
    expect(calls[1]?.prompt).toContain('Prefiero comillas angulares.')
  })

  it('names no user preferences when the user has none', async () => {
    const { run, calls } = setup()

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.'] }])

    expect(calls[0]?.prompt).not.toContain('<preferencias-usuario>')
  })

  it('frames literary fiction as editorial work', async () => {
    const { run, calls } = setup()

    await run([{ id: '0', parts: ['Lo mató al alba.'] }], 'narrativa-literaria')

    expect(calls[0]?.prompt).toContain('<marco-editorial>')
  })

  it.each([
    [548, 'ZONA VERDE', 549],
    [549, 'ZONA AMARILLA', 550],
    [799, 'ZONA AMARILLA', 800],
    [800, 'ZONA ROJA', 801]
  ])('counts %i pattern words plus the heading into the %s', async (words, zone, total) => {
    const patterns = Array.from({ length: words }, () => 'palabra').join(' ')
    const profile = `# Perfil

## PATRONES VIVOS

### Estilo
${patterns}

## CRITERIOS
fuera de la sección`
    const { run, calls } = setup({ profile })

    await run([{ id: '0', parts: ['Texto.'] }])

    // "Estilo" is a word of the section too.
    const update = calls.find((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)
    expect(update?.prompt).toContain(`PATRONES VIVOS: ${total} palabras`)
    expect(update?.prompt).toContain(`ESTADO: ${zone}`)
  })

  it('counts living patterns up to the end of a profile that ends with that section', async () => {
    const { run, calls } = setup({ profile: '# Perfil\n\n## PATRONES VIVOS\n\nuno dos tres' })

    await run([{ id: '0', parts: ['Texto.'] }])

    const update = calls.find((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)
    expect(update?.prompt).toContain('PATRONES VIVOS: 3 palabras')
  })

  it('counts no living patterns in a profile without that section', async () => {
    const { run, calls } = setup({ profile: '# Perfil\n\nSolo notas.' })

    await run([{ id: '0', parts: ['Texto.'] }])

    const update = calls.find((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)
    expect(update?.prompt).toContain('PATRONES VIVOS: 0 palabras')
    expect(update?.prompt).toContain('ESTADO: ZONA VERDE')
  })

  it('tells the model there is no profile when the document has an empty one', async () => {
    const { run, calls } = setup({ profile: '' })

    await run([{ id: '0', parts: ['Texto.'] }])

    expect(calls[0]?.prompt).toContain('Este documento todavía no tiene perfil.')
  })

  it('learns the conventions every part observed', async () => {
    const { run, calls } = setup()

    await run([{ id: '0', parts: ['Ayer fuistes al mercado.', 'Otro texto.'] }])

    const update = calls.find((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)
    expect(update?.prompt).toContain('Convenciones que el texto sigue')
    expect(update?.prompt.match(/Cita con comillas angulares/g)).toHaveLength(2)
  })

  it('updates the profile from conventions alone', async () => {
    const { analyses, bodies, step, calls, documents } = setup()
    analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: '0', parts: 1 }] })
    const learn = {
      analysisId: 'a1',
      documentId: DOC,
      suggestions: [],
      cleanPatterns: [],
      conventions: ['Cifras en letra']
    }

    await bodies[PROFILE_WORKFLOW]?.(learn, step, { id: 'profile' })

    expect(calls).toHaveLength(1)
    expect(analyses.get('a1')?.profile).toBe('updated')
    expect(documents.get(DOC)?.profileMarkdown).toBe('# Perfil actualizado')
  })

  // OpenWorkflow replays a stored step output as it was saved, before parts reported conventions.
  it.each([
    ['correct-text', { suggestions: [], cleanPatterns: ['tildes'] }],
    ['save', { suggestions: [], cleanPatterns: ['tildes'] }]
  ])('learns from a part whose stored %s output has no conventions', async (name, stored) => {
    const { run, calls } = setup({ replayed: { [name]: stored } })

    const analysis = await run([{ id: '0', parts: ['Otro texto.'] }])

    const update = calls.find((c) => c.system === DOCUMENT_PROFILE_AGENT_INSTRUCTIONS)
    expect(update?.prompt).toMatch(/Convenciones que el texto sigue[^:]*:\n\[\]/)
    expect(analysis?.profile).toBe('updated')
  })

  it('learns from a profile update stored before conventions existed', async () => {
    const { analyses, bodies, step, calls } = setup()
    analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: '0', parts: 1 }] })
    const learn = { analysisId: 'a1', documentId: DOC, suggestions: [], cleanPatterns: ['tildes'] }

    await bodies[PROFILE_WORKFLOW]?.(learn, step, { id: 'profile' })

    expect(calls[0]?.prompt).toMatch(/Convenciones que el texto sigue[^:]*:\n\[\]/)
  })

  it('starts a new document with a conventions section between patterns and criteria', () => {
    const order = ['## PATRONES VIVOS', '## CONVENCIONES', '## CRITERIOS DE INTERVENCIÓN']

    const positions = order.map((heading) => INITIAL_STYLE_PROFILE.indexOf(heading))

    expect(positions.every((at) => at >= 0)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
  })
})
