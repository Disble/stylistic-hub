import { dirname, join } from 'node:path'
import { createDuckDbFile } from '../../adapters/duckdb/file'
import { createDuckDbReader } from '../../adapters/duckdb/reader'
import { createDuckDbRecorder } from '../../adapters/duckdb/recorder'
import { createPiLlm } from '../../adapters/pi/pi-llm'
import { readHistory } from '../../adapters/sqlite/observability-history'
import type { Recorder } from '../../ports/recorder'
import { createChosenModel } from '../../adapters/pi/pi-runtime'
import { openDatabase } from '../../adapters/sqlite/database'
import { ensureCertificates } from '../../adapters/tls/certificates'
import { createObservabilityService } from '../../observability/observability-service'
import { LOCAL_ACCESS } from '../../../shared/hub-origin'
import { SERVER_VERSION } from '../../../shared/versions'
import {
  createExperiments,
  createHub,
  createPipeline,
  createRepositories,
  createWorkflowRuntime,
  languageToolAccess,
  listenOnLocal,
  listenOnLoopback,
  reportLocalAccess,
  readLaunchOptions
} from './start-backend.helpers'

/** Starts the backend utility process: reads its arguments, opens the database and serves the API on both loopback addresses. */
export async function startBackend(): Promise<void> {
  const options = readLaunchOptions()
  /** The hub database, migrated before any request; the workflows keep it open. */
  const db = openDatabase(options.db)
  const pi = await createChosenModel(options.pi)
  const repositories = createRepositories(db)
  const pipeline = createPipeline(repositories, pi)
  /** What the backend did, kept beside the hub database; the file is opened when there is something to keep or to read. */
  const observabilityPath = join(dirname(options.db), 'observability.duckdb')
  const observabilityFile = createDuckDbFile({ path: observabilityPath, history: () => readHistory(db) })
  const recorder = createDuckDbRecorder({
    path: observabilityPath,
    log: (message) => console.error(`backend: ${message}`),
    file: observabilityFile
  })
  /** The record read back, over the one open file, with the hub database's statuses and titles. */
  const authorReader = createDuckDbReader({ path: observabilityPath, file: observabilityFile })
  const observability = createObservabilityService({
    reader: authorReader,
    analyses: repositories.analyses,
    documents: repositories.documents
  })
  /** Structured calls to the model of their pipeline step, or the one chosen on the Provider screen, at its faster tier while the user's switch is on. */
  const piLlm = (into: Recorder) =>
    createPiLlm({
      stream: (m, c, o) => pi.runtime.stream(m, c, o),
      getModel: pi.getModel,
      modelFor: (step) => pi.modelFor(pipeline.chosenModel(step)),
      modelById: pi.modelById,
      fastMode: () => repositories.preferences.getFastMode(),
      recorder: into
    })
  const llm = piLlm(recorder)
  /** Tests replay recorded parts, and their model records into `experiments.duckdb`, never into the author's file. */
  const experiments = createExperiments(
    repositories,
    db,
    authorReader,
    piLlm,
    join(dirname(options.db), 'experiments.duckdb')
  )
  const tls = await ensureCertificates(options.certs)
  const engine = await createWorkflowRuntime(
    options.db,
    llm,
    repositories,
    languageToolAccess(options),
    pipeline,
    recorder
  )
  const { https, local } = createHub(options, {
    pi,
    llm,
    repositories,
    pipeline,
    engine,
    recorder,
    observability,
    experiments
  })
  listenOnLoopback(https, options.port, tls)
  listenOnLocal(local, LOCAL_ACCESS.port, reportLocalAccess)
  console.log(
    `backend ${SERVER_VERSION} listening on https://localhost:${options.port} and http://127.0.0.1:${LOCAL_ACCESS.port}`
  )
}
