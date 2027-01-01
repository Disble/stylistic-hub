import { createHmac } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAnalysisService } from '../../../../analysis/analysis-service'
import { createFeedbackService } from '../../../../feedback/feedback-service'
import { createObservabilityService } from '../../../../observability/observability-service'
import type { WorkflowEngine } from '../../../../ports/workflow-engine'
import { createPipelineService } from '../../../../pipeline/pipeline-service'
import { createProfileUpdater } from '../../../../profile/profile-updater'
import { createDuckDbFile } from '../../../duckdb/file'
import { createDuckDbReader } from '../../../duckdb/reader'
import { createObservabilityMcp } from '../../../mcp'
import { SqliteAnalysisRepository } from '../../../sqlite/analysis-repository'
import { openDatabase } from '../../../sqlite/database'
import { SqliteDocumentRepository } from '../../../sqlite/document-repository'
import { SqliteFeedbackRepository } from '../../../sqlite/feedback-repository'
import { SqlitePreferencesRepository } from '../../../sqlite/preferences-repository'
import { SqliteStepSettingsRepository } from '../../../sqlite/step-settings-repository'
import { apiV1, createAgentActivity } from '../../api-v1'
import { experimentsOver } from '../../api-v1/__tests__/experiments'
import { createHttpApp } from '../app'
import { servedModules } from '../app.helpers'
import type { AccessPolicy, HttpAppOptions } from '../app.types'

/** Token the app under test expects. */
export const token = 'a'.repeat(64)
/** A module's token as the hub derives it: HMAC-SHA256 of "module:<id>" keyed by the hub token. */
export const moduleToken = (id: string) => createHmac('sha256', token).update(`module:${id}`).digest('hex')
/** The proof of a module token for a nonce, written out apart from the hub's own function (src/shared/signing/hub-proof). */
export const proofOf = (key: string, nonce: string) =>
  createHmac('sha256', key).update(`hub-proof:${nonce}`).digest('hex')
/** The trusted HTTPS access of the tests, on a port nothing listens on. */
export const trusted: AccessPolicy = { scheme: 'https', port: 3000, trusted: true }
/** The untrusted local access of the tests. */
export const local: AccessPolicy = { scheme: 'http', port: 3001, trusted: false }

/** The API's dependencies over an in-memory database and an engine that runs nothing; the observability record is the file at `observabilityPath`, absent unless a test writes one. */
function services(observabilityPath = join(tmpdir(), 'hub-app-test-no-such-folder', 'observability.duckdb')) {
  const db = openDatabase(':memory:')
  const documents = new SqliteDocumentRepository(db)
  const analyses = new SqliteAnalysisRepository(db)
  const engine: WorkflowEngine = {
    start: async () => 'run',
    get: async () => undefined,
    cancel: async () => {}
  }
  const preferences = new SqlitePreferencesRepository(db)
  return {
    serverVersion: '0.0.1',
    analyses: createAnalysisService({
      documents,
      analyses,
      engine,
      model: async () => ({ provider: 'opencode-go', id: 'deepseek-v4.1-flash', name: 'DeepSeek V4.1 Flash' })
    }),
    feedback: createFeedbackService({ analyses, feedback: new SqliteFeedbackRepository(db), engine }),
    documents,
    profile: createProfileUpdater(documents),
    inquire: async () => ({ threadId: '3f1c2b8e-4d5a-4e6f-9a7b-1c2d3e4f5a6b', answer: 'Editorial answer.' }),
    proposals: {
      propose: async () => ({ markdown: '', summary: '' }),
      prepare: async () => async () => ({ markdown: '', summary: '' }),
      imageSupport: async () => ({ supported: false, model: undefined })
    },
    preferences,
    pipeline: createPipelineService({
      settings: new SqliteStepSettingsRepository(db),
      preferences,
      effectiveModel: async () => null
    }),
    agent: createAgentActivity(),
    experiments: experimentsOver(db).service,
    canvas: experimentsOver(db).canvas,
    fastSupport: async () => ({ supported: false, model: null }),
    inquiryModels: async () => ({ models: [], defaultModel: null }),
    suggestions: analyses,
    reportApplyFailure: () => {},
    observability: createObservabilityService({
      reader: createDuckDbReader({
        path: observabilityPath,
        file: createDuckDbFile({ path: observabilityPath })
      }),
      analyses,
      documents
    })
  }
}

/** Simulates the TCP peer @hono/node-server exposes to getConnInfo. */
export function fromPeer(remoteAddress: string) {
  return {
    incoming: {
      socket: {
        remoteAddress,
        remotePort: 51000,
        remoteFamily: remoteAddress.includes(':') ? 'IPv6' : 'IPv4'
      }
    }
  }
}

/** The `/api/v1` router, built once over the modules a shell serves. */
export function routerOf(modules: HttpAppOptions['modules'] = []) {
  return apiV1({ ...services(), modules: servedModules(modules) })
}

/** One shell of the hub: `access` fixes its policy; the router is the one given, or a new one. */
export function shell(
  access: AccessPolicy,
  extra: Partial<Pick<HttpAppOptions, 'addinDir' | 'modules' | 'router' | 'onMcpRequest'>> & {
    observabilityPath?: string
  } = {}
) {
  const modules = extra.modules ?? []
  const api = services(extra.observabilityPath)
  return createHttpApp({
    access,
    token,
    moduleToken,
    hubProof: proofOf,
    router: extra.router ?? apiV1({ ...api, modules: servedModules(modules) }),
    mcp: createObservabilityMcp(api.observability),
    ...(extra.onMcpRequest !== undefined && { onMcpRequest: extra.onMcpRequest }),
    modules,
    ...(extra.addinDir !== undefined && { addinDir: extra.addinDir })
  })
}
