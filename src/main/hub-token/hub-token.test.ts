import { createHmac } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { agentToken, loadOrCreateHubToken, writeAgentToken } from './hub-token'
import { AGENT_LABEL } from './hub-token.constants'

/** Fresh folder for each test. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-token-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('loadOrCreateHubToken', () => {
  it('creates a 256-bit hex token and stores it', () => {
    const file = join(dir, 'hub-token')

    const token = loadOrCreateHubToken(file)

    expect(token).toMatch(/^[0-9a-f]{64}$/)
    expect(readFileSync(file, 'utf8')).toBe(token)
  })

  it('returns the stored token on later starts', () => {
    const file = join(dir, 'hub-token')
    const first = loadOrCreateHubToken(file)

    expect(loadOrCreateHubToken(file)).toBe(first)
  })

  it('replaces a stored value that is not a valid token', () => {
    const file = join(dir, 'hub-token')
    writeFileSync(file, 'short')

    const token = loadOrCreateHubToken(file)

    expect(token).toMatch(/^[0-9a-f]{64}$/)
    expect(token).not.toBe('short')
  })

  it('creates two different tokens for two installs', () => {
    expect(loadOrCreateHubToken(join(dir, 'a'))).not.toBe(loadOrCreateHubToken(join(dir, 'b')))
  })
})

describe('writeAgentToken', () => {
  /** A hub token, invented. */
  const hub = 'a'.repeat(64)

  it('writes the agent token the backend accepts, derived from the hub token', () => {
    const file = join(dir, 'agent-token')

    writeAgentToken(file, hub)

    expect(readFileSync(file, 'utf8')).toBe(agentToken(hub))
    // The shell may not import the backend, so the label is compared with the backend's source and the
    // derivation with the one both sides document: HMAC-SHA256 of the label, keyed by the hub token, in hex.
    const source = readFileSync(
      join(import.meta.dirname, '../../backend/adapters/http/module-tokens/module-tokens.constants.ts'),
      'utf8'
    )
    expect(/AGENT_TOKEN_LABEL = '([^']+)'/.exec(source)?.[1]).toBe(AGENT_LABEL)
    expect(agentToken(hub)).toBe(createHmac('sha256', hub).update(AGENT_LABEL).digest('hex'))
    expect(readFileSync(file, 'utf8')).not.toBe(hub)
  })

  it('rewrites the file when the hub token changes, and leaves it as it is otherwise', () => {
    const file = join(dir, 'agent-token')
    writeAgentToken(file, hub)
    writeAgentToken(file, hub)
    expect(readFileSync(file, 'utf8')).toBe(agentToken(hub))

    writeAgentToken(file, 'b'.repeat(64))

    expect(readFileSync(file, 'utf8')).toBe(agentToken('b'.repeat(64)))
    expect(readFileSync(file, 'utf8')).not.toBe(agentToken(hub))
  })

  it('creates the folder, and keeps the file to its owner', () => {
    const file = join(dir, 'nested', 'agent-token')

    writeAgentToken(file, hub)

    expect(readFileSync(file, 'utf8')).toBe(agentToken(hub))
    if (process.platform !== 'win32') expect(statSync(file).mode & 0o777).toBe(0o600)
  })

  it('leaves the hub to start when the file cannot be written', () => {
    // A folder stands where the file should be.
    const file = join(dir, 'agent-token')
    mkdirSync(file)

    expect(() => writeAgentToken(file, 'a'.repeat(64))).not.toThrow()
  })
})
