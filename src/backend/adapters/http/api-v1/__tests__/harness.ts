import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach } from 'vitest'
import { createAnalysisService, type ChosenModel } from '../../../../analysis/analysis-service'
import {
  ANALYSIS_WORKFLOW,
  analysisWorkflow,
  analyzePartWorkflow,
  PART_WORKFLOW,
  PROFILE_WORKFLOW,
  updateProfileWorkflow
} from '../../../../analysis/analysis-workflow'
import { updateDocumentStyleProfileResultSchema } from '../../../../analysis/schemas'
import { createFeedbackService } from '../../../../feedback/feedback-service'
import { createObservabilityService } from '../../../../observability/observability-service'
import {
  FEEDBACK_WORKFLOW,
  feedbackWorkflow,
  PROCESS_FEEDBACK_WORKFLOW,
  processFeedbackWorkflow
} from '../../../../feedback/feedback-workflow'
import { processFeedbackResultSchema } from '../../../../feedback/schemas'
import type {
  LlmPort,
  LlmProgress,
  LlmToolCall,
  StructuredCallInput,
  ToolLlmPort
} from '../../../../ports/llm'
import type { SpecialistSource, WebSearchSource } from '../../../../ports/research'
import { createPipelineService } from '../../../../pipeline/pipeline-service'
import { createConversation } from '../../../../inquiry/conversation'
import { askInvestigator } from '../../../../inquiry/investigator'
import { createResearchTools } from '../../../../inquiry/sources'
import { SqliteInquiryRepository } from '../../../sqlite/inquiry-repository'
import { createProfileProposer } from '../../../../profile/profile-proposal'
import { createProfileUpdater } from '../../../../profile/profile-updater'
import { createDuckDbFile } from '../../../duckdb/file'
import { createDuckDbReader } from '../../../duckdb/reader'
import { createDuckDbRecorder } from '../../../duckdb/recorder'
import { createOpenWorkflowEngine } from '../../../openworkflow/engine'
import { SqliteAnalysisRepository } from '../../../sqlite/analysis-repository'
import { openDatabase } from '../../../sqlite/database'
import { SqliteDocumentRepository } from '../../../sqlite/document-repository'
import { SqliteFeedbackRepository } from '../../../sqlite/feedback-repository'
import { SqlitePreferencesRepository } from '../../../sqlite/preferences-repository'
import { SqliteStepSettingsRepository } from '../../../sqlite/step-settings-repository'
import { createAgentActivity } from '../agent-activity'
import { experimentsOver } from './experiments'
import { apiV1 } from '../api-v1'

/** A document id as the add-in stores it. */
export const DOC = '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b'
/** The model chosen on the Provider screen. */
export const FLASH: ChosenModel = {
  provider: 'opencode-go',
  id: 'deepseek-v4.1-flash',
  name: 'DeepSeek V4.1 Flash'
}

/** A suggestion the add-in could not apply in Word, as its task pane reports it. */
export const APPLY_FAILURE = {
  suggestionId: '0123456789abcdef',
  documentId: DOC,
  reason: 'not-found',
  stage: 'anchor',
  message: 'No encontrado',
  observedText: 'ni personas mayores que',
  addinVersion: '1.4.2',
  host: { platform: 'PC', version: '16.0.18129' }
}

/** One chunk of the user's novel. */
export const CHUNK = { id: '0', text: 'Huérfana, sin techo, ni persona mayores que cuidaran de ella.' }

/**
 * Opens a fresh hub database before each test and closes it after, and returns the `setup` that builds
 * the API over it. Call it once in the describe block that needs the API.
 */
export function useApiV1() {
  /** Fresh folder for each test's databases. */
  let dir: string
  /** This test's hub database. */
  let db: DatabaseSync
  /** Stops this test's engine. */
  let stop: () => Promise<void> = async () => {}
  /** Closes the observability file of this test, if the test opened it. */
  let closeFile: () => Promise<void> = async () => {}

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'hub-api-v1-'))
    db = openDatabase(join(dir, 'stylistic.db'))
  })

  afterEach(async () => {
    await stop()
    await closeFile()
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })

  /**
   * The API over the real services, repositories and OpenWorkflow engine; only the model is fake.
   * A prompt containing `fail` makes the model fail as a provider does; `progress` is what the model reports
   * while it works on a profile proposal, and `hang` makes that call wait until its signal aborts, `throws` makes it fail with that error, and
   * `images: false` is a model that does not read images. `correctionProgress` is what the model reports while it
   * corrects a part, and `hold` keeps that call waiting until `release()`, so a test can read the live progress.
   */
  async function setup({
    model = FLASH,
    fail,
    progress = [],
    hang = false,
    throws,
    images = true,
    correctionProgress = [],
    hold = false,
    fast = { supported: false, model: `${FLASH.provider}/${FLASH.id}` },
    offered = [],
    inquiry
  }: {
    model?: ChosenModel | null
    fail?: string
    progress?: LlmProgress[]
    hang?: boolean
    throws?: Error
    images?: boolean
    correctionProgress?: LlmProgress[]
    hold?: boolean
    /** What the chosen model offers for fast mode: whether it has a faster tier, and its `provider/id`. */
    fast?: { supported: boolean; model: string | null }
    /** The `provider/id` models Pi offers besides the chosen one, which a step may pick for itself. */
    offered?: string[]
    /** A fake specialist source, an optional web source and the tool calls the model makes for an editorial question. */
    inquiry?: {
      source: SpecialistSource
      webSource?: WebSearchSource
      calls: { name: string; input: { query: string } }[]
      answer: string
      webSuggested?: true
    }
  } = {}) {
    const documents = new SqliteDocumentRepository(db)
    const analyses = new SqliteAnalysisRepository(db)
    const feedback = new SqliteFeedbackRepository(db)
    const profile = createProfileUpdater(documents)
    /** Every model call, in order, so a test can read the prompt it was given. */
    const calls: StructuredCallInput<unknown>[] = []
    /** One entry for each model call that was abandoned through its signal. */
    const aborted: boolean[] = []
    /** Lets the held correction calls answer. */
    let release: () => void = () => {}
    const held = hold ? new Promise<void>((resolve) => (release = resolve)) : undefined
    /** The answer of a profile update call, or nothing when the schema is another one. */
    const profileAnswer = async (input: StructuredCallInput<unknown>): Promise<unknown> => {
      if (input.schema !== updateDocumentStyleProfileResultSchema) return undefined
      for (const event of progress) input.onProgress?.(event)
      if (throws) throw throws
      if (hang) {
        await new Promise<void>((resolve) => input.signal?.addEventListener('abort', () => resolve()))
        aborted.push(true)
      }
      return { profileMarkdown: '# Perfil actualizado', changeSummary: 'Añadido un patrón.' }
    }
    /** The answer of a feedback call, or nothing when the schema is another one. */
    const feedbackAnswer = (input: StructuredCallInput<unknown>): unknown => {
      if (input.schema !== processFeedbackResultSchema) return undefined
      return {
        status: 'updated',
        decisionSummary: 'El autor usa voseo.',
        profileMarkdown: '# Perfil con voseo'
      }
    }
    const structuredCall = async (input: StructuredCallInput<unknown>): Promise<unknown> => {
      calls.push(input)
      if (input.step === 'editorial-inquiry') return input.schema.parse({ answer: 'The adjective repeats.' })
      if (fail && input.prompt.includes(fail))
        throw new Error('The model request failed: 400 {"type":"MissingSessionID"}')
      const profile = await profileAnswer(input)
      if (profile !== undefined) return profile
      const feedback = feedbackAnswer(input)
      if (feedback !== undefined) return feedback
      for (const event of correctionProgress) input.onProgress?.(event)
      await held
      return input.schema.parse({
        suggestions: [
          {
            type: 'track-change',
            context: 'ni persona mayores que',
            anchor: 'persona mayores',
            suggestedText: 'personas mayores',
            justification: 'Concordancia de número.',
            category: 'gramatica',
            severity: 'high'
          }
        ],
        cleanPatterns: [],
        conventions: []
      })
    }
    const llm: ToolLlmPort = {
      structuredCall: structuredCall as LlmPort['structuredCall'],
      imageSupport: async () => ({ supported: images, model: model?.name }),
      callWithTools: async (input) => {
        if (input.step === 'editorial-inquiry' && inquiry) {
          calls.push(input)
          const toolCalls: LlmToolCall[] = []
          for (const wanted of inquiry.calls) {
            const tool = input.tools.find((candidate) => candidate.name === wanted.name)
            if (!tool) throw new Error(`Tool not offered: ${wanted.name}`)
            const started = Date.now()
            const output = await tool.run(wanted.input, input.signal)
            toolCalls.push({
              name: tool.name,
              input: wanted.input,
              outcome: 'ok',
              output,
              durationMs: Date.now() - started
            })
          }
          return {
            answer: input.schema.parse({
              answer: inquiry.answer,
              ...(inquiry.webSuggested ? { webSuggested: true } : {})
            }),
            toolCalls
          }
        }
        return {
          answer: input.schema.parse(await structuredCall(input)),
          toolCalls: []
        }
      }
    }
    const deps = { llm, documents, analyses, profile, correctionInstructions: async () => undefined }
    const feedbackDeps = { llm, analyses, feedback, profile }
    const engine = await createOpenWorkflowEngine({
      file: join(dir, 'workflows.db'),
      stepAttempts: 1,
      workflows: {
        [ANALYSIS_WORKFLOW]: analysisWorkflow(deps),
        [PART_WORKFLOW]: analyzePartWorkflow(deps),
        [PROFILE_WORKFLOW]: updateProfileWorkflow(deps),
        [FEEDBACK_WORKFLOW]: feedbackWorkflow(feedbackDeps),
        [PROCESS_FEEDBACK_WORKFLOW]: processFeedbackWorkflow(feedbackDeps)
      }
    })
    stop = () => engine.stop()
    /** What the API reported as apply failures, in order. */
    const reported: unknown[] = []
    const { repository: experimentRepository, service: experiments, canvas } = experimentsOver(db)
    const analysisService = createAnalysisService({
      documents,
      analyses,
      engine,
      model: async () => model ?? undefined
    })
    const preferences = new SqlitePreferencesRepository(db)
    const pipeline = createPipelineService({
      settings: new SqliteStepSettingsRepository(db),
      preferences,
      effectiveModel: async (chosen) =>
        chosen && offered.includes(chosen) ? chosen : model ? `${model.provider}/${model.id}` : null,
      fastSupported: async () => fast.supported
    })
    /** This test's observability file, which does not exist until the recorder writes to it. */
    const observabilityPath = join(dir, 'observability.duckdb')
    const observabilityFile = createDuckDbFile({ path: observabilityPath })
    closeFile = () => observabilityFile.close()
    const recorder = createDuckDbRecorder({ path: observabilityPath, log: () => {}, file: observabilityFile })
    /** What the API reports of the agents' MCP calls; a test records one as the app would. */
    const agent = createAgentActivity()
    const api = apiV1({
      serverVersion: '0.0.1',
      agent,
      experiments,
      canvas,
      analyses: analysisService,
      feedback: createFeedbackService({ analyses, feedback, engine }),
      documents,
      profile,
      inquire: createConversation(
        new SqliteInquiryRepository(db),
        analysisService.readiness,
        (thread, question, signal, allowWeb) =>
          askInvestigator(
            llm,
            thread,
            question,
            signal,
            inquiry ? createResearchTools(inquiry.source, allowWeb ? inquiry.webSource : undefined) : [],
            allowWeb
          )
      ),
      proposals: createProfileProposer({ documents, llm, readiness: analysisService.readiness }),
      preferences,
      pipeline,
      fastSupport: async () => fast,
      suggestions: analyses,
      reportApplyFailure: (line) => reported.push(line),
      modules: [{ id: 'stylistic-addon', version: '1.2.3.0' }],
      observability: createObservabilityService({
        reader: createDuckDbReader({ path: observabilityPath, file: observabilityFile }),
        analyses,
        documents
      })
    })
    /** Sends a request with a JSON body. */
    const send = (method: string, path: string, body?: unknown) =>
      api.request(path, {
        method,
        ...(body === undefined
          ? {}
          : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      })
    /** Polls a resource until its status leaves `running` or `pending`. */
    const settle = async (path: string) => {
      for (let i = 0; i < 300; i += 1) {
        const body = (await (await send('GET', path)).json()) as { status: string }
        if (body.status !== 'running' && body.status !== 'pending') return body as Record<string, unknown>
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      throw new Error(`${path} did not settle`)
    }
    /**
     * Settles the analysis, then waits for its profile update, which runs after it. A canceled analysis
     * never updates its profile, so it returns at once instead of polling for an outcome that never comes.
     */
    const settleProfile = async (path: string) => {
      const analysis = await settle(path)
      if (analysis['status'] === 'canceled') return analysis
      for (let i = 0; i < 300; i += 1) {
        if (analysis['profile'] !== 'pending') return analysis
        await new Promise((resolve) => setTimeout(resolve, 50))
        Object.assign(analysis, await (await send('GET', path)).json())
      }
      throw new Error(`${path} kept its profile pending`)
    }
    /** The `document` table as stored, to prove a request wrote nothing. */
    const documentRows = () => db.prepare('SELECT * FROM document ORDER BY document_key').all()
    return {
      api,
      send,
      settle,
      settleProfile,
      release,
      reported,
      documents,
      calls,
      aborted,
      profile,
      documentRows,
      analyses,
      recorder,
      observabilityPath,
      agent,
      experimentRepository,
      canvas
    }
  }

  return setup
}
