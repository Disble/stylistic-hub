import type {
  AgentConnection,
  DeveloperSwitches,
  ObservabilityAuthor,
  ObservabilityTotals,
  ServerStatus
} from '../../shared/bridge'

/** A running server, as most screen tests need it. */
export const RUNNING: ServerStatus = {
  state: 'running',
  version: '0.0.1',
  address: 'https://localhost:41730',
  crashes: 0
}

/** A server the hub has just launched and that does not listen yet. */
export const STARTING: ServerStatus = { ...RUNNING, state: 'starting' }

/** A server that exited and that the hub starts again. */
export const RESTARTING: ServerStatus = { ...RUNNING, state: 'restarting', crashes: 1, restartInMs: 1000 }

/** The developer switches of a hub nobody has set up: both off. */
export const SWITCHES_OFF: DeveloperSwitches = { metrics: false, experiments: false }

/** The agent connection of a hub no agent has called yet. */
export const NO_AGENT: AgentConnection = {
  address: 'https://localhost:41730/api/v1/observability/mcp',
  tokenFile: 'C:\\Users\\Ana\\AppData\\Roaming\\stylistic-hub\\agent-token',
  lastRequestAt: null
}

/** What the main process throws while the server does not listen, as the renderer receives it over IPC. */
export const UNREACHABLE_MESSAGE =
  "Error invoking remote method 'hub:profiles:list': Error: The hub server could not be reached (ECONNREFUSED)."

/** The totals of a record with nothing in it. */
export const EMPTY_TOTALS: ObservabilityTotals = {
  requests: 0,
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  reasoningTokens: 0,
  cost: 0,
  suggestions: 0,
  accepted: 0,
  rejected: 0,
  analyses: 0
}

/** What the author charts show of a record with nothing in it. */
export const EMPTY_AUTHOR: ObservabilityAuthor = {
  weeks: [],
  analyses: [],
  categories: [],
  headline: { acceptedShare: null, suggestionsPerThousandWords: null },
  previous: null
}
