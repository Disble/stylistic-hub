import type { LoginAuthType, LoginEvent } from '../login/login'
import type {
  CanvasCard,
  ExperimentDetail,
  ExperimentSummary,
  ExperimentTest
} from './bridge.experiments.types'
import type {
  ObservabilityAnalysesQuery,
  ObservabilityAnalysisDetail,
  ObservabilityAnalysisItem,
  ObservabilityBreakdownQuery,
  ObservabilityBreakdownRow,
  ObservabilityFilter,
  ObservabilityPage,
  ObservabilityRequestPage,
  ObservabilityRequestsQuery,
  ObservabilityAuthor,
  ObservabilitySeriesRow,
  ObservabilitySuggestionPage,
  ObservabilitySuggestionsQuery,
  ObservabilityTotals
} from './bridge.observability.types'

/** A Pi provider as the Provider screen shows it. */
export interface ProviderSummary {
  id: string
  name: string
  /** True once the provider has a credential. */
  configured: boolean
  /** How it is signed in: with a subscription or with an API key. Absent while it has no credential. */
  credential?: LoginAuthType
  /**
   * Why the stored credential no longer works, such as a subscription sign-in that expired and could not
   * be refreshed. Absent while it works or when there is none; the provider then needs a new sign-in.
   */
  authError?: string
  /** The sign-in methods Pi offers for this provider. */
  authMethods: { type: LoginAuthType; label: string }[]
}

/** A model of a signed-in provider. */
export interface ModelSummary {
  provider: string
  id: string
  name: string
}

/** A local, OpenAI-compatible model server and the models it lists. */
export interface LocalModel {
  baseUrl: string
  models: string[]
}

/** A vault of Obsidian's own list and whether an Obsidian plugin module is installed in it. */
export interface ObsidianVault {
  /** The vault's absolute path, as Obsidian lists it. */
  path: string
  installed: boolean
  /** The hub installed the module here, but the vault's folder no longer exists: it can only be removed (forgotten). */
  missing?: true
}

/** Where Word stands with this hub. */
export interface WordStatus {
  /**
   * A downloaded Word module is served and the backend has written its CA, so Word can be connected.
   * False before the first download: install "stylistic-word-addin" from the Library, which downloads nothing by itself.
   */
  available: boolean
  caTrusted: boolean
  addinRegistered: boolean
  /** The add-in's version, from its manifest, once it is bundled. */
  version?: string
  /**
   * The module this Word needs when it is not `WORD_MODULE_ID`: the one built for a Word older than the add-in
   * supports. Absent means `WORD_MODULE_ID`.
   */
  moduleId?: string
  /**
   * Which Word the module this Word gets works with, by year ("Word before 2024"), for any Word module the hub
   * knows. Absent when none is known: the screens say the first add-in's own requirement.
   */
  worksWith?: string
  /** The Word builds that module works with ("before 16.0.16731.20234"), for the details; absent with `worksWith`. */
  buildRange?: string
  /**
   * The id of a Word module installed here that does not work with this Word, while the module this Word gets
   * (`moduleId`) is not installed. Absent otherwise.
   */
  misfit?: string
}

/** The local server process as the Server screen shows it. */
export interface ServerStatus {
  /**
   * `restarting`: it exited unexpectedly and the hub starts it again after `restartInMs`. `rolled-back`: a
   * server version failed its health check or kept crashing, and the hub went back (or stopped); see `reason`.
   */
  state: 'starting' | 'running' | 'restarting' | 'rolled-back'
  version: string
  /** Where the task pane and the API are served. */
  address: string
  /** Unexpected exits since the hub opened. */
  crashes: number
  lastExitCode?: number
  restartInMs?: number
  /** Why the hub rolled back or stopped the server, kept for as long as the hub runs. */
  reason?: string
}

/** A release stream: `stable`, or `beta` prereleases. */
export type Channel = 'stable' | 'beta'

/** The channels the Server screen chooses: the server's and the hub's own. */
export interface Channels {
  server: Channel
  hub: Channel
}

/** One line of a component's update history, as the Library screen shows it. */
export interface HistoryLine {
  time: string
  from: string | null
  to: string | null
  outcome: 'installed' | 'failed' | 'disabled' | 'marked_bad' | 'switched'
  reason: string | null
}

/**
 * The hub's own update: none newer offered; the installer downloading and being verified; downloaded and verified,
 * installing when the hub restarts; or why the last attempt failed (the next check tries again).
 */
export type HubUpdateStatus =
  | { state: 'up-to-date' }
  | { state: 'downloading' | 'ready'; version: string }
  | { state: 'failed'; version: string; reason: string }

/** The last catalog check since the hub opened: when it ended and `ok` or why it failed. */
export interface LastCheck {
  time: string
  result: string
}

/** One card of the Library screen (odd/tasks/module-library.md S5). */
export interface LibraryComponent {
  id: string
  kind: 'server' | 'hub' | 'module'
  /** The running version; null when none is installed. */
  installed: string | null
  /** A module the user asked for, which the next catalog check installs. */
  requested: boolean
  channel: Channel
  /** The version the last verified catalog offers this install on the component's channel. */
  available: string | null
  /**
   * What each channel would install, by the update engine's rules (rollout, pulled, versions marked bad on this
   * install); null when that channel offers nothing or no catalog check has verified yet.
   */
  offers: Record<Channel, string | null>
  /** A Word module: which Word it works with, in words, for its card's name; absent for any other card. */
  worksWith?: string
  /** A Word module: the Word builds it works with, for a details row; absent with `worksWith`. */
  buildRange?: string
  /** A Word module that does not work with the Word installed on this computer; absent when it does or the build is unknown. */
  notForThisWord?: true
  /** The Obsidian plugin, when Obsidian is not on this computer; absent when it is or that is unknown. */
  obsidianMissing?: true
  /** Hub card only: where the hub's own update stands, once a catalog check verified. */
  update?: HubUpdateStatus
  /** The newest history lines first. */
  history: HistoryLine[]
}

/** What the Library screen shows. */
export interface Library {
  /** No server component is installed yet: the hub downloads it at each catalog check. */
  firstRun: boolean
  /** A catalog check succeeded since the hub opened, so `available` is known. */
  catalog: boolean
  /** A check the Library asked for (Check now, an install or uninstall) is running. */
  checking?: boolean
  /** The last check that ended since the hub opened. */
  lastCheck?: LastCheck
  /** The server, the hub, then the modules by id. */
  components: LibraryComponent[]
}

/** The writing genre of a document, which picks the rules its analyses start from. */
export type DocumentGenre = 'narrativa-literaria' | 'ensayo-academico' | 'periodismo-cultural' | 'general'

/** A document and its style profile, as the Profiles screen shows it (API v1 `Document`). */
export interface ProfileDocument {
  id: string
  /** The name the user or Word gave it; null while it has none. */
  title: string | null
  genre: DocumentGenre
  profile: {
    markdown: string
    /** When the profile was last written; null before the first analysis or save. */
    updatedAt: string | null
  }
}

/** The answer to a save: written, or refused because the profile changed since it was loaded. */
export type SaveProfileResult =
  { status: 'saved'; document: ProfileDocument } | { status: 'conflict'; current: ProfileDocument }

/** The model's revision of a profile, not yet written anywhere. */
export interface ProfileProposal {
  markdown: string
  /** What the model changed, in a sentence or two. */
  summary: string
}

/**
 * Where a proposal stands while it runs, each stage from something that really happened: `reading` while the
 * hub prepares the request, `waiting` for the model to start, `thinking` and `writing` as the model's own
 * events say, `checking` while the answer is validated. `working` is only for a server too old to report its
 * stages: the whole call is one step.
 */
export type ProposalStageName = 'reading' | 'waiting' | 'working' | 'thinking' | 'writing' | 'checking'

/** What a proposal reports while it runs: the stage it entered, or a piece of the model's thinking. */
export type ProposalProgress =
  { type: 'stage'; stage: ProposalStageName } | { type: 'thinking'; text: string }

/** A picture that goes to the model with a request: its type and its bytes in base64, already resized to fit. */
export interface ProposalImage {
  mimeType: string
  data: string
}

/** What the hub server's profile proposal can do for the model chosen now. */
export interface ProposalCapabilities {
  /** The chosen model reads images, and the server accepts them with a request. */
  images: boolean
  /** Why not, in words for the user; present when `images` is false. */
  imagesReason?: string
}

/** What a request for a proposal can carry besides its words. */
export interface ProposeOptions {
  /** Pictures the request refers to; only for a server and a model that read images (`capabilities`). */
  images?: ProposalImage[]
  /** Called with each progress event in order, before the proposal settles. */
  onProgress?: (progress: ProposalProgress) => void
}

/**
 * Where the speech model Pi's voice input runs on stands: not on this computer yet, downloading (bytes of the
 * whole model), ready to transcribe, or why the last download failed (the next one starts again).
 */
export type VoiceStatus =
  | { state: 'absent' }
  | { state: 'downloading'; receivedBytes: number; totalBytes: number }
  | { state: 'ready' }
  | { state: 'failed'; reason: string }

/**
 * Where the static checks' Java runtime and LanguageTool stand: not on this computer yet, downloading (bytes of
 * both archives together), ready, or why the last download failed.
 */
export type LanguageToolStatus =
  | { state: 'absent' }
  | { state: 'downloading'; receivedBytes: number; totalBytes: number }
  | { state: 'ready' }
  | { state: 'failed'; reason: string }

/** The fast-mode switch as the server reports it (`GET /preferences/fast-mode`, docs/api.md). */
export interface FastModeState {
  enabled: boolean
  /** True when the current default model has a fast tier, so the switch changes what is asked. */
  supported: boolean
  /** The current default model as `provider/id`, or null when none is chosen. */
  model: string | null
}

/** The two switches of the Settings screen's Developer section, as the server stores them (`GET /developer/switches`, docs/api.md). */
export interface DeveloperSwitches {
  /** Whether the Metrics screen is in the navigation. */
  metrics: boolean
  /** Whether datasets and experiments are on, with the MCP tools that run tests. */
  experiments: boolean
}

/** How an agent reaches the hub over MCP, and when one last did. */
export interface AgentConnection {
  /** The MCP endpoint's address, with this hub's port. */
  address: string
  /** The file holding the token the agent sends. */
  tokenFile: string
  /** The instant of the latest authenticated request since the backend started, or null when there was none. */
  lastRequestAt: string | null
}

/**
 * Where a step sits on the Workflow screen. A group this hub does not know comes from a newer server and is drawn
 * as a section of its own, not connected to the pipeline.
 */
type PipelineGroup = 'input' | 'analysis' | 'output' | 'learning' | 'on-request' | (string & {})

/**
 * One adjustable thing of a step with its current value (`GET /pipeline`, docs/api.md). The hub knows these kinds,
 * never the steps; a kind it does not know (from a newer server) arrives as `unknown` and is shown, not edited.
 */
export type PipelineOption =
  | {
      id: string
      kind: 'toggles'
      label: string
      groups: { id: string; label: string; description: string; defaultOn: boolean }[]
      value: Record<string, boolean>
    }
  | { id: string; kind: 'model'; label: string; value: string | null }
  | {
      id: string
      kind: 'text'
      label: string
      maxLength: number
      /** An example shown while the text is empty. */
      placeholder?: string | undefined
      value: string
    }
  | {
      id: string
      kind: 'fastMode'
      label: string
      description: string
      value: boolean
      /** False when the chosen model has no faster tier, so the switch changes nothing. */
      supported: boolean
    }
  | { id: string; kind: 'unknown'; label: string }

/** The model of a step: its own choice, what it runs with now, and whether the choice is not honored. */
interface PipelineModel {
  /** The `provider/id` chosen for this step, or null when it follows the global model. */
  chosen: string | null
  /** The `provider/id` it runs with now, or null when no model exists at all. */
  effective: string | null
  /** True when the chosen model is not available, so the step runs with the global model. */
  fallback: boolean
}

/** One step of the analysis pipeline as the server describes it. */
export interface PipelineStep {
  id: string
  group: PipelineGroup
  order: number
  fixed: boolean
  usesModel: boolean
  title: string
  /** The name of the picture on the step's card; the hub draws a generic one for a name it does not know. */
  icon?: string | undefined
  summary: string
  description: string
  modelHint?: string | undefined
  available: boolean
  unavailableReason?: string | undefined
  model?: PipelineModel | undefined
  options: PipelineOption[]
}

/** The analysis pipeline with its current values. */
export interface PipelineView {
  schemaVersion: number
  steps: PipelineStep[]
  fastMode: boolean
}

/** An analysis running now, with what the Workflow canvas shows of it (`GET /analyses?status=running`). */
export interface RunningAnalysis {
  id: string
  /** The document's title; null when it has none. */
  documentTitle: string | null
  /** Where the analysis is, for display only; null when no part runs, or the server does not say. */
  progress: { pass: string; section: string } | null
}

/** The API the preload script exposes to the renderer as `window.hub`. */
export interface HubBridge {
  versions: {
    electron: string
    node: string
  }
  provider: {
    list(): Promise<ProviderSummary[]>
    listModels(): Promise<ModelSummary[]>
    getModel(): Promise<ModelSummary | undefined>
    /** The chosen model when Pi no longer offers it at all (retired by an update), so the screen can say why none is chosen. */
    getRetiredModel(): Promise<{ provider: string; id: string } | undefined>
    setModel(provider: string, modelId: string): Promise<ModelSummary>
    logout(providerId: string): Promise<void>
    /** The local model server Pi uses, if one is connected. */
    getLocal(): Promise<LocalModel | undefined>
    /** Lists the server's models and adds them to Pi; rejects with the reason it cannot. */
    connectLocal(baseUrl: string): Promise<LocalModel>
    /** Asks the connected model server for its models; the reason it does not answer, undefined when it does. */
    checkLocal(): Promise<string | undefined>
    disconnectLocal(): Promise<void>
    /** The fast-mode switch; undefined when the server is older than the switch, so the screen shows none. */
    getFastMode(): Promise<FastModeState | undefined>
    /** Turns fast mode on or off; rejects with the reason it could not be saved. */
    setFastMode(enabled: boolean): Promise<FastModeState>
    /** Starts a sign-in; its progress arrives through `onLoginEvent`. */
    startLogin(providerId: string, type: LoginAuthType): Promise<string>
    answerPrompt(loginId: string, promptId: string, value: string): Promise<void>
    cancelLogin(loginId: string): Promise<void>
    /** Subscribes to sign-in events; returns the unsubscribe function. */
    onLoginEvent(listener: (event: LoginEvent) => void): () => void
  }
  pipeline: {
    /** The pipeline; undefined when the server is older than it, so the screen shows it read-only. */
    get(): Promise<PipelineView | undefined>
    /** Saves one option of one step and returns the step as saved; rejects with the reason it could not. */
    setOption(step: string, option: string, value: unknown): Promise<PipelineStep>
    /**
     * Makes one model the model of every AI step: the global model becomes it and each step's own choice is
     * forgotten. Returns the pipeline, or undefined when the server is older than per-step models.
     */
    useModelEverywhere(provider: string, modelId: string): Promise<PipelineView | undefined>
  }
  developer: {
    /** The developer switches; both off until the user turns them on. */
    get(): Promise<DeveloperSwitches>
    /** Saves the switches given, leaves the other as it was, and returns both; rejects with the reason it could not. */
    set(change: Partial<DeveloperSwitches>): Promise<DeveloperSwitches>
    /** The agent connection: the address and token file to give an agent, and when one last called. */
    agent(): Promise<AgentConnection>
  }
  experiments: {
    /** The experiments the agent opened, the one changed last first, with what their tests add up to. */
    list(): Promise<ExperimentSummary[]>
    /** One experiment with its tests, the newest last; rejects when there is none. */
    get(experimentId: string): Promise<ExperimentDetail>
    /**
     * Starts a planned test, which spends model tokens up to its estimate: the only call that does. Answers at
     * once with the test running; rejects when it is not planned.
     */
    startTest(testId: string): Promise<ExperimentTest>
    /** Finishes an experiment, as the user ends the session; answers it closed. Rejects when it is already closed. */
    close(experimentId: string): Promise<ExperimentDetail>
    /**
     * What the tests' record kept of a test: its replayed steps and suggestions, in the shape of a recorded analysis
     * (its `analysisId` is the test's); empty for a test that has not run. Rejects when there is no such test.
     */
    testRecord(testId: string): Promise<ObservabilityAnalysisDetail>
    /** The cards on an experiment's canvas, oldest first; rejects when there is no such experiment. */
    canvas(experimentId: string): Promise<CanvasCard[]>
    /** Stores the option the user picked on a "Choose one" card, for the agent to read; answers the card. */
    choose(cardId: string, choice: string): Promise<CanvasCard>
    /** Stores what the user wrote on a card of any kind, for the agent to read; replaces the comment before; answers the card. */
    comment(cardId: string, comment: string): Promise<CanvasCard>
  }
  analyses: {
    /** The analyses running now, the most recent first; empty when none runs or the server is older than the list. */
    running(): Promise<RunningAnalysis[]>
  }
  observability: {
    /** What the model requests of a period used, and the suggestions they produced. */
    totals(filter: ObservabilityFilter): Promise<ObservabilityTotals>
    /** One row per value of one dimension, with the period just before. */
    breakdown(query: ObservabilityBreakdownQuery): Promise<ObservabilityBreakdownRow[]>
    /** Tokens and cost per day, oldest first. */
    series(filter: ObservabilityFilter): Promise<ObservabilitySeriesRow[]>
    /** The suggestions per week, analysis and category, over the period and document, with the period before. */
    author(filter: ObservabilityFilter): Promise<ObservabilityAuthor>
    /** The analyses, newest first. */
    analyses(query: ObservabilityAnalysesQuery): Promise<ObservabilityPage<ObservabilityAnalysisItem>>
    /** The requests to the model, newest first unless sorted by duration. */
    requests(query: ObservabilityRequestsQuery): Promise<ObservabilityRequestPage>
    /** The suggestions, newest first, with the author's latest decision. */
    suggestions(query: ObservabilitySuggestionsQuery): Promise<ObservabilitySuggestionPage>
    /** One analysis with its steps and suggestions; rejects when neither the record nor the hub knows it. */
    analysis(analysisId: string): Promise<ObservabilityAnalysisDetail>
  }
  server: {
    status(): Promise<ServerStatus>
    /** Stops the server and starts it again; not counted as a crash. */
    restart(): Promise<void>
    /** Opens the hub's logs folder in Explorer. */
    openLogs(): Promise<void>
    /** Asks where to save the diagnostics zip and writes it; resolves to its path, or undefined when canceled. */
    exportDiagnostics(): Promise<string | undefined>
    /** Subscribes to status changes; returns the unsubscribe function. */
    onStatus(listener: (status: ServerStatus) => void): () => void
    channels(): Promise<Channels>
    /** Sets the channel of the server, the hub (`hub`) or an installed module (its id), then runs a catalog check. */
    setChannel(target: string, channel: Channel): Promise<void>
  }
  library: {
    list(): Promise<Library>
    /** Asks for module `id`, then runs a catalog check, which installs it. */
    install(id: string): Promise<void>
    uninstall(id: string): Promise<void>
    /** Runs a catalog check now. */
    check(): Promise<void>
    /** Quits the hub and installs its `ready` update, which starts the hub again. */
    restart(): Promise<void>
    /** Subscribes to the end of each catalog check; returns the unsubscribe function. */
    onChecked(listener: () => void): () => void
  }
  profiles: {
    /** Every document the hub knows, newest analysis first as the API orders them. */
    list(): Promise<ProfileDocument[]>
    get(id: string): Promise<ProfileDocument>
    /**
     * Writes the profile when it is still the version the editor loaded (`expectedUpdatedAt`, null for a
     * profile never written). When an analysis wrote in between, nothing is saved and the current document
     * comes back so the editor can merge.
     */
    save(id: string, markdown: string, expectedUpdatedAt: string | null): Promise<SaveProfileResult>
    /** Sets the document's title; null clears it. */
    rename(id: string, title: string | null): Promise<ProfileDocument>
    /**
     * Asks the model to revise `markdown` as `request` says. Nothing is saved; this can take minutes, and
     * `options.onProgress` hears the stages it goes through (a server that cannot report them gives one).
     */
    propose(id: string, markdown: string, request: string, options?: ProposeOptions): Promise<ProfileProposal>
    /** What a proposal can take now: whether the chosen model and the hub server read images, and why not. */
    capabilities(): Promise<ProposalCapabilities>
  }
  voice: {
    status(): Promise<VoiceStatus>
    /**
     * Downloads the speech model once, when it is not on this computer yet, and resolves with where it ended:
     * `ready`, `absent` when `cancelDownload` stopped it, or `failed`. Progress arrives through `onStatus`.
     */
    download(): Promise<VoiceStatus>
    cancelDownload(): Promise<void>
    /** Subscribes to status changes; returns the unsubscribe function. */
    onStatus(listener: (status: VoiceStatus) => void): () => void
    /**
     * Turns a recording (16 kHz mono samples, at most two minutes) into text on this computer; rejects when
     * the model is missing or decoding fails.
     */
    transcribe(pcm: Float32Array): Promise<string>
  }
  languageTool: {
    status(): Promise<LanguageToolStatus>
    /** Downloads what is missing again, and resolves with where it ended; progress arrives through `onStatus`. */
    retry(): Promise<LanguageToolStatus>
    /** Subscribes to status changes; returns the unsubscribe function. */
    onStatus(listener: (status: LanguageToolStatus) => void): () => void
  }
  word: {
    status(): Promise<WordStatus>
    /** Trusts the hub certificate (Windows asks the user) and adds Stylistic to Word. */
    connect(): Promise<void>
    disconnect(): Promise<void>
  }
  /**
   * Obsidian plugin modules (an `obsidian-plugin` component such as `stylistic-obsidian`), installed into the vaults
   * of Obsidian's own list. The main process checks every vault path against that list, so only a listed vault is written to.
   */
  obsidian: {
    /** Obsidian's vaults, each with whether module `moduleId` is installed there. */
    vaults(moduleId: string): Promise<ObsidianVault[]>
    /** Copies the module into the vault and gives it its token; rejects for a path that is not a listed vault. */
    install(moduleId: string, vaultPath: string): Promise<void>
    /** Removes the module from the vault, leaving the plugin's own saved files. */
    remove(moduleId: string, vaultPath: string): Promise<void>
  }
}

/** Types `window.hub` for the renderer. */
declare global {
  interface Window {
    hub: HubBridge
  }
}
