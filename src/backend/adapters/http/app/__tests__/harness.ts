import { createHmac } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAnalysisService } from '../../../../analysis/analysis-service'
import { createFeedbackService } from '../../../../feedback/feedback-service'
import { createObservabilityService } from '../../../../observability/observability-service'
import type { WorkflowEngine } from '../../../../ports/workflow-engine'
import { createDuckDbFile } from '../../../duckdb/file'
import { createDuckDbReader } from '../../../duckdb/reader'
import { SqliteAnalysisRepository } from '../../../sqlite/analysis-repository'
import { openDatabase } from '../../../sqlite/database'
import { SqliteDocumentRepository } from '../../../sqlite/document-repository'
import { SqliteFeedbackRepository } from '../../../sqlite/feedback-repository'
import { SqlitePreferencesRepository } from '../../../sqlite/preferences-repository'
import { SqliteStepSettingsRepository } from '../../../sqlite/step-settings-repository'
import { createPipelineService } from '../../../../pipeline/pipeline-service'
import { createProfileUpdater } from '../../../../profile/profile-updater'

/** Token the app under test expects. */
export const token = 'a'.repeat(64)
/** A module's token as the hub derives it: HMAC-SHA256 of "module:<id>" keyed by the hub token. */
export const moduleToken = (id: string) => createHmac('sha256', token).update(`module:${id}`).digest('hex')
/** Port the app under test serves on. */
export const port = 3000
/** The observability service over the file at `path`, which a test leaves absent unless it writes one. */
function observabilityAt(
  path: string,
  documents: SqliteDocumentRepository,
  analyses: SqliteAnalysisRepository
) {
  const file = createDuckDbFile({ path })
  return createObservabilityService({ reader: createDuckDbReader({ path, file }), analyses, documents })
}

/** The API's dependencies over an in-memory database and an engine that runs nothing. */
export function services(
  observabilityPath = join(tmpdir(), 'hub-app-test-no-such-folder', 'observability.duckdb')
) {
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
    fastSupport: async () => ({ supported: false, model: null }),
    suggestions: analyses,
    reportApplyFailure: () => {},
    modules: [],
    observability: observabilityAt(observabilityPath, documents, analyses)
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
