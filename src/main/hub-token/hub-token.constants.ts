/** A token is 32 random bytes, hex-encoded. */
export const TOKEN_PATTERN = /^[0-9a-f]{64}$/

/** What the agent's token is derived from; the backend's `AGENT_TOKEN_LABEL` (a test compares both sides). */
export const AGENT_LABEL = 'agent:observability'
