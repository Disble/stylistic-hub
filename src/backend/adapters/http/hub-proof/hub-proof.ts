import { Hono } from 'hono'
import { NONCE_PATTERN } from './hub-proof.constants'
import type { HubProofOptions } from './hub-proof.types'

/**
 * `GET /hub-proof?module=<id>&nonce=<hex>`, for the local access only: shows a plugin that the process behind
 * the address holds its token, by answering the HMAC of its nonce without sending the token. Needs no token.
 * An unknown module, a module that is not a plugin and a bad nonce all answer the same 401, so the route says
 * nothing about which ids exist.
 */
export function hubProofRoute({ plugins, moduleToken, proof }: HubProofOptions): Hono {
  const route = new Hono()
  route.get('/hub-proof', (c) => {
    const id = c.req.query('module')
    const nonce = c.req.query('nonce')
    if (id === undefined || nonce === undefined || !plugins.includes(id) || !NONCE_PATTERN.test(nonce))
      return c.json({ error: 'unauthorized' }, 401)
    return c.json({ proof: proof(moduleToken(id), nonce) })
  })
  return route
}
