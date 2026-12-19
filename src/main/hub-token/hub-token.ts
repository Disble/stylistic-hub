import { createHmac, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { AGENT_LABEL, TOKEN_PATTERN } from './hub-token.constants'

/**
 * Returns this install's hub token, creating it on first start. The task pane sends it as a
 * bearer token; there are no user accounts (one hub per Windows user).
 */
export function loadOrCreateHubToken(file: string): string {
  try {
    const stored = readFileSync(file, 'utf8').trim()
    if (TOKEN_PATTERN.test(stored)) return stored
  } catch {
    // First start: no token yet.
  }
  const token = randomBytes(32).toString('hex')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, token, { mode: 0o600 })
  return token
}

/**
 * The token of the agents that read the observability record: the backend's `agentToken`, derived the same
 * way (HMAC-SHA256 of a fixed label keyed by the hub token; the shell may not import backend code).
 */
export function agentToken(hubToken: string): string {
  return createHmac('sha256', hubToken).update(AGENT_LABEL).digest('hex')
}

/**
 * Writes the agent's token to `file`, for the agent's own configuration to read, with the hub token's mode.
 * It is derived from the hub token, so a new hub token rewrites it at the next start.
 */
export function writeAgentToken(file: string, hubToken: string): void {
  const token = agentToken(hubToken)
  try {
    if (readFileSync(file, 'utf8') === token) return
  } catch {
    // No file yet.
  }
  try {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, token, { mode: 0o600 })
  } catch {
    // The file serves agents only: one that cannot be written must not stop the hub from starting.
  }
}
