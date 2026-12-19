import { getConnInfo } from '@hono/node-server/conninfo'
import { Hono } from 'hono'
import { bearerAuth } from 'hono/bearer-auth'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { ipRestriction } from 'hono/ip-restriction'
import { secureHeaders } from 'hono/secure-headers'
import { addinRoutes } from '../addin-routes'
import { apiV1 } from '../api-v1'
import { createObservabilityMcp } from '../../mcp'
import { hostAllowlist } from '../host-allowlist'
import { moduleToken, tokenVerifier } from '../module-tokens'
import { problem } from '../problem'
import { LOOPBACK, MCP_PATH } from './app.constants'
import type { HttpAppOptions } from './app.types'

/**
 * Builds the hub's HTTP surface. Every request must come from loopback with one of our Host
 * names; the API also requires the task pane's origin for CORS and a token, and answers every
 * error it can as `application/problem+json`. The hub token reaches every route; a module's own
 * token, which its task pane receives instead, reaches only the scopes the module declared.
 */
export function createHttpApp({ token, port, addinDir, modules, ...api }: HttpAppOptions): Hono {
  const app = new Hono()

  app.use(hostAllowlist([`localhost:${port}`, `127.0.0.1:${port}`]))
  app.use(ipRestriction(getConnInfo, { allowList: LOOPBACK }))
  // No HSTS: it is per host, not per port, so it would force HTTPS on the user's other localhost servers.
  app.use(secureHeaders({ strictTransportSecurity: false }))
  app.use('/api/*', cors({ origin: `https://localhost:${port}` }))
  const mcp = createObservabilityMcp(api.observability)
  const verify = tokenVerifier(token, modules)
  app.use('/api/*', bearerAuth({ verifyToken: (sent, c) => verify(sent, c.req.path) }))

  // The agents' MCP endpoint, inside the bearer check above: its first path segment gives it the `observability` scope.
  app.all(MCP_PATH, (c) => mcp(c.req.raw))
  app.route('/api/v1', apiV1({ ...api, modules }))
  app.notFound((c) =>
    c.req.path.startsWith('/api/') || c.req.path.startsWith('/m/')
      ? problem(c, 404, 'not_found', `No route ${c.req.method} ${c.req.path}.`)
      : c.text('Not found', 404)
  )
  app.onError((error, c) => {
    // bearerAuth answers a malformed header (an empty token, another scheme) with 400 and a
    // challenge; to the task pane that is a missing token, like its 401.
    if (
      error instanceof HTTPException &&
      (error.status === 401 || error.res?.headers.has('WWW-Authenticate'))
    ) {
      return problem(c, 401, 'unauthorized', 'Send the hub token as "Authorization: Bearer <token>".')
    }
    // Hono's own refusals before validation: malformed JSON (400), a body that is not JSON (415).
    if (error instanceof HTTPException && error.status < 500) {
      return problem(c, error.status, 'validation_failed', error.message)
    }
    console.error(error)
    return problem(c, 500, 'internal_error', error.message)
  })
  // Registered last: the API paths above never fall through to the add-in's files.
  for (const { id, dir } of modules)
    app.route(`/m/${id}`, addinRoutes({ dir, token: moduleToken(token, id), mount: `/m/${id}` }))
  if (addinDir) app.route('/', addinRoutes({ dir: addinDir, token }))

  return app
}
