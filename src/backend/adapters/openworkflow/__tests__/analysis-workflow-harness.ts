import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach } from 'vitest'
import { SqliteAnalysisRepository } from '../../sqlite/analysis-repository'
import { openDatabase } from '../../sqlite/database'
import { SqliteDocumentRepository } from '../../sqlite/document-repository'
import type { LlmPort, LlmProgress, StructuredCallInput } from '../../../ports/llm'
import type { Recorder } from '../../../ports/recorder'
import type { Step, WorkflowBody } from '../../../ports/workflow-engine'
import { INITIAL_STYLE_PROFILE } from '../../../profile/document-context'
import { createProfileUpdater } from '../../../profile/profile-updater'
import {
  ANALYSIS_WORKFLOW,
  analysisWorkflow,
  analyzePartWorkflow,
  PART_WORKFLOW,
  PROFILE_WORKFLOW,
  updateProfileWorkflow,
  type AnalysisInput
} from '../../../analysis/analysis-workflow'
import type { Analysis } from '../../../analysis/analysis'
import { messageOf } from '../../../analysis/errors'
import { updateDocumentStyleProfileResultSchema } from '../../../analysis/schemas'
import type { StaticChecks } from '../../../analysis/static-findings'

/** A document key as the add-in generates it. */
export const DOC = '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b'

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

/** This test's database, open between the hooks below. */
export function database(): DatabaseSync {
  return db
}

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
export function setup({
  instructions,
  profile = INITIAL_STYLE_PROFILE,
  fail,
  failProfile = false,
  profileAnswer = '# Perfil actualizado',
  progress = [],
  replayed = {},
  staticChecks,
  answer,
  recorder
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
  /** The static checks wired into the workflow; none when omitted. */
  staticChecks?: StaticChecks
  /** Replaces the correction model's answer for a prompt, for tests that need another one. */
  answer?: (prompt: string) => unknown
  /** Where the workflows record their local steps; nowhere when omitted. */
  recorder?: Recorder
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
    return input.schema.parse(answer ? answer(input.prompt) : correctionFor(input.prompt))
  }
  const deps = {
    llm: { structuredCall } as LlmPort,
    documents,
    analyses,
    profile: createProfileUpdater(documents),
    correctionInstructions: async () => instructions,
    staticChecks,
    recorder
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
