import { createServer } from 'node:https'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { serve } from '@hono/node-server'
import type { DatabaseSync } from 'node:sqlite'
import type { ApplyFailureMessage, LanguageToolWantedMessage } from '../../../shared/backend-messages'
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
import { createLanguageToolChecker } from '../../adapters/languagetool'
import { createEchoChecker } from '../../adapters/stylistic-lint'
import { createHttpApp } from '../../adapters/http/app'
import { fastSupportOf } from '../../adapters/pi/fast-tier'
import { createOpenWorkflowEngine } from '../../adapters/openworkflow/engine'
import { SqliteAnalysisRepository } from '../../adapters/sqlite/analysis-repository'
import { SqliteDocumentRepository } from '../../adapters/sqlite/document-repository'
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
import { createPipelineService } from '../../pipeline/pipeline-service'
import { PIPELINE_STEP, STATIC_CHECK_GROUPS_OPTION_ID } from '../../pipeline/pipeline-catalog'
import { loadModules, type ServedModule } from '../../modules'
import { createProfileProposer } from '../../profile/profile-proposal'
import { createProfileUpdater } from '../../profile/profile-updater'
import type { PipelineService } from '../../pipeline/pipeline-service'
import type { ObservabilityService } from '../../observability/observability-service'
import type { Recorder } from '../../ports/recorder'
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
    languageToolUrl: process.env['STYLISTIC_LANGUAGETOOL_URL'] || undefined
  }
}

/** The main process's end of this utilityProcess; absent when the backend runs on its own. */
function parentPortOf() {
  return (
    process as {
      parentPort?: { postMessage(message: ApplyFailureMessage | LanguageToolWantedMessage): void }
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

/** The HTTP surface both listeners serve, over the repositories, the engine and the chosen model. */
export function createHub(
  options: LaunchOptions,
  {
    pi,
    llm,
    repositories,
    pipeline,
    engine,
    recorder,
    observability
  }: {
    pi: ChosenPi
    llm: PiLlm
    repositories: Repositories
    pipeline: PipelineService
    engine: WorkflowRuntime
    recorder: Recorder
    observability: ObservabilityService
  }
): HubApp {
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
  return createHttpApp({
    token: options.token,
    port: options.port,
    serverVersion: SERVER_VERSION,
    analyses: analysisService,
    feedback: createFeedbackService({ analyses, feedback, engine, recorder }),
    documents,
    profile,
    proposals: createProfileProposer({ documents, llm, readiness: analysisService.readiness }),
    preferences,
    pipeline,
    observability,
    fastSupport: async () => fastSupportOf(await pi.getModel()),
    suggestions: analyses,
    // The main process owns the user's opt-in and the logs folder; it decides whether the line is written.
    reportApplyFailure: (line) => parentPort?.postMessage({ type: 'apply-failure', line }),
    addinDir: options.addin,
    modules: options.modules
  })
}

/** Serves `app` over HTTPS on one loopback address; an address the machine lacks is skipped for `::1`. */
function listenOn(
  hostname: string,
  app: HubApp,
  port: number,
  tls: Awaited<ReturnType<typeof ensureCertificates>>
): void {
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
}

/** Listens on both loopback addresses and nothing else: `localhost` may resolve to either. */
export function listenOnLoopback(
  app: HubApp,
  port: number,
  tls: Awaited<ReturnType<typeof ensureCertificates>>
): void {
  for (const hostname of ['127.0.0.1', '::1']) listenOn(hostname, app, port, tls)
}
