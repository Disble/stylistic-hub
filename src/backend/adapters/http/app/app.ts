import { getConnInfo } from '@hono/node-server/conninfo'
import { Hono } from 'hono'
import { bearerAuth } from 'hono/bearer-auth'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { ipRestriction } from 'hono/ip-restriction'
import { secureHeaders } from 'hono/secure-headers'
import { addinRoutes } from '../addin-routes'
import { hostAllowlist } from '../host-allowlist'
import { hubProofRoute } from '../hub-proof'
import { tokenVerifier } from '../module-tokens'
import { problem } from '../problem'
import { LOOPBACK, MCP_PATH } from './app.constants'
import { servedModules } from './app.helpers'
import type { HttpAppOptions } from './app.types'

/**
 * Builds one shell of the hub's HTTP surface, for one access. Every request must come from loopback with one
 * of our Host names; the API requires a token and answers every error it can as `application/problem+json`.
 * The `/api/v1` router is the same for every shell; the access decides the rest. A trusted access also grants
 * CORS to the task pane's origin, serves the add-ins' files and takes the hub token, and a Word module's own
 * token for the scopes it declared. An access that is not trusted does none of that: it takes only the tokens
 * of plugin modules and answers the identity proof at `/hub-proof`.
 */
export function createHttpApp({
  access,
  token,
  addinDir,
  modules,
  moduleToken,
  hubProof,
  router,
  mcp,
  onMcpRequest
}: HttpAppOptions): Hono {
  const app = new Hono()
  const { scheme, port, trusted } = access

  app.use(hostAllowlist([`localhost:${port}`, `127.0.0.1:${port}`]))
  app.use(ipRestriction(getConnInfo, { allowList: LOOPBACK }))
  // No HSTS: it is per host, not per port, so it would force HTTPS on the user's other localhost servers.
  app.use(secureHeaders({ strictTransportSecurity: false }))
  if (trusted) app.use('/api/*', cors({ origin: `${scheme}://localhost:${port}` }))
  const verify = tokenVerifier(token, modules, moduleToken, trusted)
  app.use('/api/*', bearerAuth({ verifyToken: (sent, c) => verify(sent, c.req.path) }))
  if (!trusted) {
    const plugins = modules.filter(({ kind }) => kind !== undefined).map(({ id }) => id)
    app.route('/', hubProofRoute({ plugins, moduleToken, proof: hubProof }))
  }

  // The agents' MCP endpoint, inside the bearer check above: its first path segment gives it the
  // `observability` scope, and only a trusted access takes the agent's token. A request that got this far is
  // authenticated, which is what the Settings screen's agent status counts.
  if (trusted && mcp)
    app.all(MCP_PATH, (c) => {
      onMcpRequest?.()
      return mcp(c.req.raw)
    })
  const served = servedModules(modules)
  app.route('/api/v1', router)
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
  if (trusted) {
    // Registered last: the API paths above never fall through to the add-in's files.
    for (const { id, dir } of served)
      app.route(`/m/${id}`, addinRoutes({ dir, token: moduleToken(id), mount: `/m/${id}` }))
    if (addinDir) app.route('/', addinRoutes({ dir: addinDir, token }))
  }

  return app
}
