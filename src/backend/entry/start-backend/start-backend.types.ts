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
  /** Where the main process runs LanguageTool, from the environment; absent for an older hub. */
  languageToolUrl: string | undefined
  /** The absolute path of the packaged dlexa executable, from the environment; absent when it is not shipped. */
  dlexaPath: string | undefined
  /** The absolute path of the author's optional Exa key file, from the environment; the file may be absent. */
  exaKeyFile: string | undefined
}

/** How the analysis reaches LanguageTool: its address, and a request that the main process start it. */
export interface LanguageToolAccess {
  url: string | undefined
  /** Tells the main process an analysis wants the server; it starts it when it is not running. */
  request: () => void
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
