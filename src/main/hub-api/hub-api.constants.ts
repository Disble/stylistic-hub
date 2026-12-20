/** How long an ordinary API call may take before it counts as failed. */
export const CALL_TIMEOUT_MS = 30_000

/**
 * How long a profile proposal may take: the backend gives the model 180 s, so the hub waits a little longer
 * and the backend's own timeout is what the user sees.
 */
export const PROPOSAL_TIMEOUT_MS = 200_000

/** Where the server says what its profile proposal can do; a server without it does not stream. */
export const CAPABILITIES_PATH = '/api/v1/profile/proposal/capabilities'

/** The fast-mode switch (`GET` and `PUT`); a server from before it answers 404. */
export const FAST_MODE_PATH = '/api/v1/preferences/fast-mode'

/** The analysis pipeline (`GET`), its options (`PUT …/steps/{step}/options/{option}`) and step models (`DELETE …/models`); a server from before it answers 404. */
export const PIPELINE_PATH = '/api/v1/pipeline'

/** The analyses (`GET ?status=running` lists the running ones); a server from before it answers 404. */
export const ANALYSES_PATH = '/api/v1/analyses'

/** The developer switches (`GET` and `PUT`). */
export const DEVELOPER_PATH = '/api/v1/developer/switches'

/** When an agent last called the MCP endpoint (`GET`). */
export const AGENT_PATH = '/api/v1/observability/agent'

/** The agents' MCP endpoint, which the Settings screen gives to copy. */
export const MCP_PATH = '/api/v1/observability/mcp'

/** The experiments (`GET`), one experiment (`GET /{id}`) and the start of a planned test (`POST /tests/{id}/start`). */
export const EXPERIMENTS_PATH = '/api/v1/experiments'
