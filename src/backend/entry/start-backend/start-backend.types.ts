import type { createHttpApp } from '../../adapters/http/app'
import type { createOpenWorkflowEngine } from '../../adapters/openworkflow/engine'
import type { createPiLlm } from '../../adapters/pi/pi-llm'
import type { createChosenModel } from '../../adapters/pi/pi-runtime'
import type { ServedModule } from '../../modules'
import type { createRepositories } from './start-backend.helpers'

/** What the main process tells the backend when it forks it, checked. */
export interface LaunchOptions {
  certs: string
  db: string
  pi: string
  port: number
  /** The add-in's folder; without it the hub serves only the API. */
  addin: string | undefined
  token: string
  modules: ServedModule[]
}

/** Pi over the directory the main process signs in to. */
export type ChosenPi = Awaited<ReturnType<typeof createChosenModel>>

/** Structured calls to the model chosen on the Provider screen. */
export type PiLlm = ReturnType<typeof createPiLlm>

/** The hub's repositories and the profile updater over one database. */
export type Repositories = ReturnType<typeof createRepositories>

/** The durable workflow engine. */
export type WorkflowRuntime = Awaited<ReturnType<typeof createOpenWorkflowEngine>>

/** The HTTP surface both listeners serve. */
export type HubApp = ReturnType<typeof createHttpApp>
