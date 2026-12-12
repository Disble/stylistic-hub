import { createPiLlm } from '../../adapters/pi/pi-llm'
import { createChosenModel } from '../../adapters/pi/pi-runtime'
import { openDatabase } from '../../adapters/sqlite/database'
import { ensureCertificates } from '../../adapters/tls/certificates'
import { SERVER_VERSION } from '../../../shared/versions'
import {
  createHub,
  createRepositories,
  createWorkflowRuntime,
  listenOnLoopback,
  readLaunchOptions
} from './start-backend.helpers'

/** Starts the backend utility process: reads its arguments, opens the database and serves the API on both loopback addresses. */
export async function startBackend(): Promise<void> {
  const options = readLaunchOptions()
  /** The hub database, migrated before any request; the workflows keep it open. */
  const db = openDatabase(options.db)
  const pi = await createChosenModel(options.pi)
  /** Structured calls to the model chosen on the Provider screen. */
  const llm = createPiLlm({ complete: (m, c, o) => pi.runtime.complete(m, c, o), getModel: pi.getModel })
  const tls = await ensureCertificates(options.certs)
  const repositories = createRepositories(db)
  const engine = await createWorkflowRuntime(options.db, llm, repositories)
  const app = createHub(options, { pi, llm, repositories, engine })
  listenOnLoopback(app, options.port, tls)
  console.log(`backend ${SERVER_VERSION} listening on https://localhost:${options.port}`)
}
