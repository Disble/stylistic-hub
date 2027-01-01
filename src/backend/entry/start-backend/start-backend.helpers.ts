import { existsSync } from 'node:fs'
import { createServer } from 'node:https'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { serve } from '@hono/node-server'
import type { DatabaseSync } from 'node:sqlite'
import type {
  ApplyFailureMessage,
  LanguageToolWantedMessage,
  LocalAccessUnavailableMessage
} from '../../../shared/backend-messages'
import { HUB_ACCESS, LOCAL_ACCESS } from '../../../shared/hub-origin'
import { hubProof } from '../../../shared/signing/hub-proof'
import { moduleToken } from '../../../shared/signing/module-token'
import { SERVER_VERSION } from '../../../shared/versions'
import { createAnalysisService } from '../../analysis/analysis-service'
import type { StaticChecks } from '../../analysis/static-findings'
import {
  ANALYSIS_WORKFLOW,
  analysisWorkflow,
  analyzePartWorkflow,
  PART_WORKFLOW,
  PROFILE_WORKFLOW,
  updateProfileWorkflow
} from '../../analysis/analysis-workflow'
import { createDlexaSource } from '../../adapters/dlexa'
import { createExaSource, readExaKeyFile, withQuotaFallback } from '../../adapters/exa'
import { createKeenableSource } from '../../adapters/keenable'
import { createLanguageToolChecker } from '../../adapters/languagetool'
import { createEchoChecker } from '../../adapters/stylistic-lint'
import { apiV1, createAgentActivity } from '../../adapters/http/api-v1'
import { createHttpApp, servedModules, type AccessPolicy } from '../../adapters/http/app'
import { createDuckDbFile } from '../../adapters/duckdb/file'
import { createDuckDbReader } from '../../adapters/duckdb/reader'
import { createDuckDbRecorder } from '../../adapters/duckdb/recorder'
import { createObservabilityMcp } from '../../adapters/mcp'
import { fastSupportOf } from '../../adapters/pi/fast-tier'
import { providerErrorCode } from '../../adapters/pi/pi-llm'
import { createOpenWorkflowEngine } from '../../adapters/openworkflow/engine'
import { SqliteAnalysisRepository } from '../../adapters/sqlite/analysis-repository'
import { SqliteDocumentRepository } from '../../adapters/sqlite/document-repository'
import { SqliteExperimentRepository } from '../../adapters/sqlite/experiment-repository'
import { SqliteFeedbackRepository } from '../../adapters/sqlite/feedback-repository'
import { SqlitePreferencesRepository } from '../../adapters/sqlite/preferences-repository'
import { SqliteStepSettingsRepository } from '../../adapters/sqlite/step-settings-repository'
import type { ensureCertificates } from '../../adapters/tls/certificates'
import { createFeedbackService } from '../../feedback/feedback-service'
import {
  FEEDBACK_WORKFLOW,
  feedbackWorkflow,
  PROCESS_FEEDBACK_WORKFLOW,
  processFeedbackWorkflow
} from '../../feedback/feedback-workflow'
import { ProgressTracker } from '../../analysis/analysis-progress'
import type { InquiryProgressState } from '../../inquiry/progress'
import { createPipelineService } from '../../pipeline/pipeline-service'
import { PIPELINE_STEP, STATIC_CHECK_GROUPS_OPTION_ID } from '../../pipeline/pipeline-catalog'
import { loadModules, type ServedModule } from '../../modules'
import { createConversation } from '../../inquiry/conversation'
import { askInvestigator } from '../../inquiry/investigator'
import { createResearchTools } from '../../inquiry/sources'
import { SqliteInquiryRepository } from '../../adapters/sqlite/inquiry-repository'
import { createProfileProposer } from '../../profile/profile-proposal'
import { createProfileUpdater } from '../../profile/profile-updater'
import type { PipelineService } from '../../pipeline/pipeline-service'
import type { ObservabilityService } from '../../observability/observability-service'
import { createCanvas, type CanvasService } from '../../experiments/canvas'
import { createExperimentsService, type ExperimentsService } from '../../experiments/experiments-service'
import { createReplay } from '../../experiments/replay'
import type { LlmPort, LlmTool } from '../../ports/llm'
import type { ObservabilityReader } from '../../ports/observability-reader'
import type { Recorder } from '../../ports/recorder'
import type { WebSearchSource } from '../../ports/research'
import { AVAILABILITY_TIMEOUT_MS, LOCAL_ADDRESS, LOOPBACK_ADDRESSES } from './start-backend.constants'
import type {
  ChosenPi,
  HubApp,
  LanguageToolAccess,
  LaunchOptions,
  PiLlm,
  Repositories,
  WorkflowRuntime
} from './start-backend.types'

/** Stops the process with a message when the backend cannot start as it was launched. */
function failLaunch(message: string): never {
  console.error(`backend: ${message}`)
  return process.exit(2)
}

/** Modules to serve at `/m/<id>/`, from the environment: older servers would exit on a new flag. */
function readModules(): ServedModule[] {
  try {
    return loadModules(process.env['STYLISTIC_MODULES'])
  } catch (error) {
    return failLaunch((error as Error).message)
  }
}

/** Whether every value is given, which narrows them all to text. */
function allPresent<T extends Record<string, string | undefined>>(
  values: T
): values is T & Record<keyof T, string> {
  return Object.values(values).every((value) => Boolean(value))
}

/** Reads the arguments the main process passes when it forks this utility process and the hub token. */
export function readLaunchOptions(): LaunchOptions {
  const { values } = parseArgs({
    options: {
      certs: { type: 'string' },
      db: { type: 'string' },
      pi: { type: 'string' },
      // Optional: without it the hub serves only the API.
      addin: { type: 'string' },
      port: { type: 'string' }
    },
    strict: true
  })
  /** The hub token arrives through the environment so it never shows in a process listing. */
  const token = process.env['STYLISTIC_HUB_TOKEN']
  // Child processes the backend starts later (Pi tools, for instance) must not inherit it.
  delete process.env['STYLISTIC_HUB_TOKEN']
  const required = { certs: values.certs, db: values.db, pi: values.pi, port: values.port, token }
  if (!allPresent(required)) {
    return failLaunch('missing --certs, --db, --pi, --port or STYLISTIC_HUB_TOKEN')
  }
  const { certs, db, pi, port, token: hubToken } = required
  return {
    certs,
    db,
    pi,
    port: Number(port),
    addin: values.addin,
    token: hubToken,
    modules: readModules(),
    // The environment, not an argument: older hubs do not set it, and a server told more than it knows must start.
    languageToolUrl: process.env['STYLISTIC_LANGUAGETOOL_URL'] || undefined,
    dlexaPath: process.env['STYLISTIC_DLEXA_PATH'] || undefined,
    exaKeyFile: process.env['STYLISTIC_EXA_KEY_FILE'] || undefined
  }
}

/**
 * The tools of one question over the packaged dlexa executable and Exa's web search, with the keyless
 * Keenable source as its optional quota backup. Without the executable or with a missing file the RAE
 * tools are absent; the web tool is offered only when the question allows it, so consent stays in
 * createResearchTools.
 */
export function inquiryToolsFor(
  dlexaPath: string | undefined,
  web?: WebSearchSource,
  backup?: WebSearchSource
): (allowWeb?: boolean) => LlmTool[] {
  const source = dlexaPath && existsSync(dlexaPath) ? createDlexaSource({ executable: dlexaPath }) : undefined
  const webSource = web && backup ? withQuotaFallback(web, backup) : web
  return (allowWeb = false) => createResearchTools(source, allowWeb ? webSource : undefined)
}

/** The main process's end of this utilityProcess; absent when the backend runs on its own. */
function parentPortOf() {
  return (
    process as {
      parentPort?: {
        postMessage(
          message: ApplyFailureMessage | LanguageToolWantedMessage | LocalAccessUnavailableMessage
        ): void
      }
    }
  ).parentPort
}

/** LanguageTool as the analysis reaches it; asking for it is a message to the main process, which owns the server. */
export function languageToolAccess(options: LaunchOptions): LanguageToolAccess {
  return {
    url: options.languageToolUrl,
    request: () => parentPortOf()?.postMessage({ type: 'languagetool-wanted' })
  }
}

/**
 * The checks of the `static-check` step, built once per backend process. The Quick checks switches are
 * read from the pipeline on each part, so a switch applies to the next analysis, and each group keeps the
 * catalog's default until someone changes it.
 */
export function createStaticChecks(
  languageTool: LanguageToolAccess,
  pipeline: Pick<PipelineService, 'toggles'>
): StaticChecks {
  return {
    languageTool: createLanguageToolChecker({
      access: languageTool,
      fetch,
      log: (line) => console.warn(`backend: ${line}`)
    }),
    echoes: createEchoChecker(),
    groups: () => {
      const switches = pipeline.toggles(PIPELINE_STEP.staticCheck, STATIC_CHECK_GROUPS_OPTION_ID)
      return Promise.resolve({
        spelling: switches['spelling'] === true,
        styleHabits: switches['styleHabits'] === true,
        overusedPhrases: switches['overusedPhrases'] === true
      })
    }
  }
}

/** The hub's repositories over one database, and the profile updater that serializes profile writes. */
export function createRepositories(db: DatabaseSync) {
  const documents = new SqliteDocumentRepository(db)
  return {
    preferences: new SqlitePreferencesRepository(db),
    stepSettings: new SqliteStepSettingsRepository(db),
    documents,
    analyses: new SqliteAnalysisRepository(db),
    inquiries: new SqliteInquiryRepository(db),
    feedback: new SqliteFeedbackRepository(db),
    profile: createProfileUpdater(documents)
  }
}

/**
 * The analysis pipeline over its stores. A step's model is resolved in one place, Pi's `modelFor`, which the
 * view here and the structured calls both use, so what the Workflow screen says is what runs.
 */
export function createPipeline({ stepSettings, preferences }: Repositories, pi: ChosenPi) {
  return createPipelineService({
    settings: stepSettings,
    preferences,
    effectiveModel: async (chosen) => {
      const model = await pi.modelFor(chosen)
      return model ? `${model.provider}/${model.id}` : null
    },
    fastSupported: async () => fastSupportOf(await pi.getModel()).supported
  })
}

/** Durable runs in OpenWorkflow's own file next to the hub database, with the workflows both services start. */
export function createWorkflowRuntime(
  dbFile: string,
  llm: PiLlm,
  repositories: Repositories,
  languageTool: LanguageToolAccess,
  pipeline: PipelineService,
  recorder: Recorder
) {
  const { documents, analyses, feedback, profile, preferences } = repositories
  const analysisDeps = {
    llm,
    documents,
    analyses,
    profile,
    correctionInstructions: () => Promise.resolve(preferences.getCorrectionInstructions() ?? undefined),
    staticChecks: createStaticChecks(languageTool, pipeline),
    recorder
  }
  const feedbackDeps = { llm, analyses, feedback, profile }
  return createOpenWorkflowEngine({
    file: join(dirname(dbFile), 'workflows.db'),
    workflows: {
      [ANALYSIS_WORKFLOW]: analysisWorkflow(analysisDeps),
      [PART_WORKFLOW]: analyzePartWorkflow(analysisDeps),
      [PROFILE_WORKFLOW]: updateProfileWorkflow(analysisDeps),
      [FEEDBACK_WORKFLOW]: feedbackWorkflow(feedbackDeps),
      [PROCESS_FEEDBACK_WORKFLOW]: processFeedbackWorkflow(feedbackDeps)
    }
  })
}

/**
 * The experiments: tests replay parts of the author's record, read only, and write to a record of their own
 * (`experiments.duckdb` beside the hub database) through a model that records there. The author's record and its
 * recorder are never given to anything that runs a test.
 */
export function createExperiments(
  repositories: Repositories,
  db: DatabaseSync,
  authorReader: ObservabilityReader,
  modelRecordingTo: (recorder: Recorder) => LlmPort,
  path: string
): { service: ExperimentsService; canvas: CanvasService } {
  const file = createDuckDbFile({ path })
  const recorder = createDuckDbRecorder({
    path,
    log: (message) => console.error(`backend: ${message}`),
    file
  })
  const { documents, preferences, analyses } = repositories
  const repository = new SqliteExperimentRepository(db)
  const service = createExperimentsService({
    repository,
    analyses,
    reader: authorReader,
    testsReader: createDuckDbReader({ path, file }),
    replay: createReplay({
      reader: authorReader,
      llm: modelRecordingTo(recorder),
      recorder,
      current: {
        genre: (documentKey) => (documentKey === null ? undefined : documents.get(documentKey)?.genre),
        instructions: async () => preferences.getCorrectionInstructions() ?? undefined
      }
    })
  })
  return { service, canvas: createCanvas({ repository }) }
}

/**
 * The usable models and the default model of the editorial step, with Pi's sign-in check bounded so a stalled
 * sign-in never delays availability past its deadline; each call starts a fresh check.
 */
export async function inquiryModelsOf(
  pi: Pick<ChosenPi, 'listModels'>,
  pipeline: Pick<PipelineService, 'view'>
): Promise<{ models: { id: string; name: string; provider?: string }[]; defaultModel: string | null }> {
  const signal = AbortSignal.timeout(AVAILABILITY_TIMEOUT_MS)
  const pending = pi.listModels(signal)
  const models = await new Promise<{ id: string; name: string; provider?: string }[]>((resolve, reject) => {
    const onAbort = () => reject(signal.reason)
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
    pending.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        resolve(value)
      },
      (error) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      }
    )
  })
  const view = await pipeline.view()
  const step = view.steps.find((candidate) => candidate.id === PIPELINE_STEP.editorialInquiry)
  return { models, defaultModel: step?.model?.effective ?? null }
}

/**
 * The hub's two shells over one API: the `/api/v1` router and its services are built once and mounted in the
 * trusted HTTPS shell and in the local plain-HTTP one, whose policies come from `HUB_ACCESS` and `LOCAL_ACCESS`.
 */
export function createHub(
  options: LaunchOptions,
  {
    pi,
    llm,
    repositories,
    pipeline,
    engine,
    recorder,
    observability,
    experiments
  }: {
    pi: ChosenPi
    llm: PiLlm
    repositories: Repositories
    pipeline: PipelineService
    engine: WorkflowRuntime
    recorder: Recorder
    observability: ObservabilityService
    experiments: { service: ExperimentsService; canvas: CanvasService }
  }
): { https: HubApp; local: HubApp } {
  const { documents, analyses, feedback, profile, preferences } = repositories
  const parentPort = parentPortOf()
  const analysisService = createAnalysisService({
    documents,
    analyses,
    engine,
    model: async () => {
      const model = await pi.getModel()
      return model && { provider: model.provider, id: model.id, name: model.name }
    }
  })
  /** When an agent last called the MCP endpoint: counted by the app, read by the route the Settings screen polls. */
  const agent = createAgentActivity()
  const inquiryTools = inquiryToolsFor(
    options.dlexaPath,
    createExaSource({ apiKey: () => readExaKeyFile(options.exaKeyFile) }),
    createKeenableSource()
  )
  /** The live steps of the editorial questions, in memory only, keyed by the client's progress id. */
  const inquiryProgress = new ProgressTracker<InquiryProgressState>(() => 0)
  const inquiryModels = () => inquiryModelsOf(pi, pipeline)
  const router = apiV1({
    serverVersion: SERVER_VERSION,
    agent,
    experiments: experiments.service,
    canvas: experiments.canvas,
    analyses: analysisService,
    feedback: createFeedbackService({ analyses, feedback, engine, recorder }),
    documents,
    profile,
    inquire: createConversation(
      repositories.inquiries,
      analysisService.readiness,
      (thread, question, signal, allowWeb, options) =>
        askInvestigator(llm, thread, question, signal, inquiryTools(allowWeb), allowWeb, options),
      {
        progress: inquiryProgress,
        models: async () => (await inquiryModels()).models,
        classifyProviderError: providerErrorCode
      }
    ),
    proposals: createProfileProposer({ documents, llm, readiness: analysisService.readiness }),
    preferences,
    pipeline,
    observability,
    fastSupport: async () => fastSupportOf(await pi.getModel()),
    inquiryModels,
    inquiryProgress: (progressId) => inquiryProgress.of(progressId),
    suggestions: analyses,
    // The main process owns the user's opt-in and the logs folder; it decides whether the line is written.
    reportApplyFailure: (line) => parentPort?.postMessage({ type: 'apply-failure', line }),
    modules: servedModules(options.modules)
  })
  // The experiment tools exist only while the user's switch is on, read for each request.
  const mcp = createObservabilityMcp(observability, {
    service: experiments.service,
    canvas: experiments.canvas,
    enabled: () => preferences.getDeveloperSwitches().experiments
  })
  const shell = (access: AccessPolicy) =>
    createHttpApp({
      access,
      token: options.token,
      addinDir: options.addin,
      modules: options.modules,
      moduleToken: (id) => moduleToken(options.token, id),
      hubProof,
      router,
      mcp,
      onMcpRequest: agent.record
    })
  // The launch decides the HTTPS port; the local access has a port of its own.
  return { https: shell({ ...HUB_ACCESS, port: options.port }), local: shell(LOCAL_ACCESS) }
}

/** Serves `app` over HTTPS on one loopback address; an address the machine lacks is skipped for `::1`. */
function listenOn(
  hostname: string,
  app: HubApp,
  port: number,
  tls: Awaited<ReturnType<typeof ensureCertificates>>
) {
  const server = serve({
    fetch: app.fetch,
    port,
    hostname,
    createServer,
    serverOptions: { key: tls.key, cert: tls.cert }
  })
  server.on('error', (error: NodeJS.ErrnoException) => {
    // A machine without IPv6 loopback still serves on 127.0.0.1.
    if (hostname === '::1' && error.code === 'EADDRNOTAVAIL') return
    console.error(`backend: cannot listen on ${hostname}:${port}: ${error.message}`)
    process.exit(1)
  })
  return server
}

/** Listens on both loopback addresses and nothing else: `localhost` may resolve to either. */
export function listenOnLoopback(
  app: HubApp,
  port: number,
  tls: Awaited<ReturnType<typeof ensureCertificates>>
) {
  return LOOPBACK_ADDRESSES.map((hostname) => listenOn(hostname, app, port, tls))
}

/**
 * Serves the local access over plain HTTP on `127.0.0.1` only, the one address the plugin uses. There is no
 * `::1` listener on purpose: `/hub-proof` needs no token, so with `127.0.0.1` held by another process a hub
 * answering on `::1` would let that process relay the plugin's proof request and collect its token. A bind
 * that fails is logged and handed to `report`; the HTTPS access and the process are unaffected, and there is
 * no retry on another port.
 */
export function listenOnLocal(
  app: HubApp,
  port: number,
  report: (failure: Omit<LocalAccessUnavailableMessage, 'type'>) => void
) {
  const hostname = LOCAL_ADDRESS
  const server = serve({ fetch: app.fetch, port, hostname })
  server.on('error', (error: NodeJS.ErrnoException) => {
    const message = `cannot listen on http://${hostname}:${port}: ${error.message}`
    console.error(`backend: ${message}`)
    report({ address: hostname, port, code: error.code, message })
  })
  return server
}

/** Tells the main process the local access lost an address; it is told, not asked, and may ignore it. */
export function reportLocalAccess(failure: Omit<LocalAccessUnavailableMessage, 'type'>): void {
  parentPortOf()?.postMessage({ type: 'local-access-unavailable', ...failure })
}
