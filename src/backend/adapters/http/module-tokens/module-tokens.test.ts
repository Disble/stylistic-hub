import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { agentToken, tokenVerifier } from './module-tokens'

/** A hub token, invented. */
const HUB = 'a'.repeat(64)
/** A module's token as the hub derives it: HMAC-SHA256 of "module:<id>" keyed by the hub token. */
const moduleToken = (hub: string, id: string) =>
  createHmac('sha256', hub).update(`module:${id}`).digest('hex')

describe('agentToken', () => {
  it('is deterministic and changes with the hub token', () => {
    expect(agentToken(HUB)).toBe(agentToken(HUB))
    expect(agentToken(HUB)).toMatch(/^[0-9a-f]{64}$/)
    expect(agentToken(HUB)).not.toBe(agentToken('b'.repeat(64)))
  })

  it.each(['agent', 'observability', 'agent:observability', 'module:agent:observability', ''])(
    'differs from the token of a module called %j and from the hub token',
    (id) => {
      expect(agentToken(HUB)).not.toBe(moduleToken(HUB, id))
      expect(agentToken(HUB)).not.toBe(HUB)
    }
  )
})

describe('tokenVerifier, with the agent token', () => {
  const modules = [{ id: 'word', scopes: ['status' as const] }]
  const verify = tokenVerifier(HUB, modules, (id) => moduleToken(HUB, id), true)
  const agent = agentToken(HUB)

  it('accepts it on the observability scope only', () => {
    expect(verify(agent, '/api/v1/observability/totals')).toBe(true)
    expect(verify(agent, '/api/v1/observability/mcp')).toBe(true)
    for (const path of [
      '/api/v1/status',
      '/api/v1/modules',
      '/api/v1/analyses',
      '/openapi.json',
      '/api/v1/openapi.json'
    ])
      expect(verify(agent, path)).toBe(false)
  })

  it('still lets the hub token through every route', () => {
    expect(verify(HUB, '/api/v1/status')).toBe(true)
    expect(verify(HUB, '/api/v1/observability/mcp')).toBe(true)
  })

  it('refuses it on an access that is not trusted, like the hub token', () => {
    const local = tokenVerifier(HUB, modules, (id) => moduleToken(HUB, id), false)

    expect(local(agent, '/api/v1/observability/totals')).toBe(false)
    expect(local(agent, '/api/v1/observability/mcp')).toBe(false)
  })

  it('refuses the agent token of another hub', () => {
    expect(verify(agentToken('c'.repeat(64)), '/api/v1/observability/totals')).toBe(false)
  })
})
