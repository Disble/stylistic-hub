import type {
  LanguageToolStatus,
  Library,
  LibraryComponent,
  ModelSummary,
  ProfileDocument,
  ProviderSummary,
  RunningAnalysis,
  ServerStatus
} from '../../../src/shared/bridge'
import REAL_MODELS from './real-models.json'

/** Invented providers of the default scenario. */
export const PROVIDERS: ProviderSummary[] = [
  { id: 'openai', name: 'ChatGPT Plus/Pro', configured: true, authMethods: [] },
  { id: 'anthropic', name: 'Claude Pro/Max', configured: true, authMethods: [] },
  { id: 'google', name: 'Google Gemini', configured: false, authMethods: [] }
]

/** Invented models of the default scenario. */
export const MODELS: ModelSummary[] = [
  { provider: 'openai', id: 'gpt-5', name: 'GPT-5' },
  { provider: 'openai', id: 'gpt-5-mini', name: 'GPT-5 mini' },
  { provider: 'openai', id: 'gpt-5-codex', name: 'GPT-5 Codex' },
  { provider: 'openai', id: 'o4-mini', name: 'o4-mini' },
  { provider: 'anthropic', id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' },
  { provider: 'anthropic', id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5' },
  { provider: 'anthropic', id: 'claude-opus-4-1', name: 'Claude Opus 4.1' },
  { provider: 'local', id: 'qwen3:8b', name: 'Qwen 3 8B' }
]

/** The `real=1` scenario: the provider catalog's own list (a long one), with only two providers signed in. */
export const REAL_PROVIDERS: ProviderSummary[] = [
  { id: 'openai-codex', name: 'ChatGPT Plus/Pro (Codex Subscription)', configured: true, authMethods: [] },
  { id: 'openai', name: 'OpenAI', configured: true, authMethods: [] }
]

/** Model ids and names of the catalog, nothing of any user. */
export const REAL_MODEL_LIST = REAL_MODELS as ModelSummary[]

/** Model every step uses when the scenario does not mix them. */
export const GLOBAL_MODEL = 'openai/gpt-5'

/** Model every step uses in the `real=1` scenario. */
export const REAL_GLOBAL_MODEL = 'openai-codex/gpt-6.1-sol'

/** Per-step models of the mixed scenario (the default). */
export const MIXED_SETTINGS: Record<string, Record<string, unknown>> = {
  correction: { model: 'anthropic/claude-sonnet-4-5' },
  feedback: { model: 'openai/gpt-5-mini' },
  'profile-chat': { model: 'local/qwen3:8b' }
}

/** Invented correction instructions, one per line. */
export const INSTRUCTIONS = 'Keep the narrator informal\nPrefer short paragraphs\nNever change dialogue'

/** The analysis of `scene=running`: "Chapter 3", in its correction pass, as the approved mockup shows it. */
export const RUNNING_ANALYSIS: RunningAnalysis = {
  id: '00000000-0000-4000-8000-000000000003',
  documentTitle: 'Chapter 3',
  progress: { pass: 'correction', section: 'writing' }
}

/** A failed upgrade that cannot restore its backup, shown by `scene=rollback-refused`. */
export const REFUSED_ROLLBACK: ServerStatus = {
  state: 'rolled-back',
  version: '1.3.0',
  address: 'https://localhost:41730',
  crashes: 0,
  restartRefused: true,
  reason: 'No readable database backup. The server is stopped until a newer version is installed.'
}

/** An invented profile for editing in `scene=profile`. */
export const PREVIEW_PROFILE: ProfileDocument = {
  id: 'preview-novel',
  title: 'The Glass Orchard',
  genre: 'narrativa-literaria',
  profile: {
    markdown: '# Perfil estilístico del documento\n\n## Patrones\n\n- Conservar las pausas en el diálogo.\n',
    updatedAt: '2026-12-21T10:00:00.000Z'
  }
}

/** The `lt=` scenarios: where the spelling and grammar download stands (invented sizes and reason). */
export const LANGUAGE_TOOL_SCENES: Record<string, LanguageToolStatus> = {
  absent: { state: 'absent' },
  downloading: { state: 'downloading', receivedBytes: 124_000_000, totalBytes: 301_000_000 },
  failed: { state: 'failed', reason: 'connection timed out' },
  ready: { state: 'ready' }
}

/** How long the preview's retry shows the download before it finishes. */
export const LANGUAGE_TOOL_RETRY_MS = 1500

/** A component installed and current at 1.2.0 on the stable channel. */
const INSTALLED: Omit<LibraryComponent, 'id' | 'kind'> = {
  installed: '1.2.0',
  requested: false,
  channel: 'stable',
  available: '1.2.0',
  offers: { stable: '1.2.0', beta: '1.2.0' },
  history: []
}

/** The server card, current. */
const SERVER_COMPONENT: LibraryComponent = { ...INSTALLED, id: 'server', kind: 'server' }

/** The Library with every component current. */
const CURRENT_LIBRARY: Library = {
  firstRun: false,
  catalog: true,
  lastCheck: { time: '2026-10-22T15:54:00.000Z', result: 'ok' },
  components: [
    SERVER_COMPONENT,
    { ...INSTALLED, id: 'stylistic-hub', kind: 'hub', update: { state: 'up-to-date' } },
    { ...INSTALLED, id: 'stylistic-word-addin', kind: 'module' }
  ]
}

/** The `library=<state>` scenarios: current, pending, failed and legacy Word without a catalog. */
export const LIBRARY_SCENES: Record<string, Library> = {
  current: CURRENT_LIBRARY,
  pending: {
    ...CURRENT_LIBRARY,
    components: [
      { ...SERVER_COMPONENT, available: '1.3.0', offers: { stable: '1.3.0', beta: '1.3.0' } },
      ...CURRENT_LIBRARY.components.slice(1)
    ]
  },
  failed: { ...CURRENT_LIBRARY, lastCheck: { time: '2026-10-22T15:54:00.000Z', result: 'network' } },
  legacy: {
    firstRun: false,
    catalog: false,
    components: [SERVER_COMPONENT, { ...INSTALLED, id: 'stylistic-word-addin-legacy', kind: 'module' }]
  }
}

/** How long the preview's Check now runs. */
export const LIBRARY_CHECK_MS = 1500
