import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { HOST_BRIDGE_GUARD } from './addin-routes.constants'
import { versionAssets } from './addin-routes.helpers'
import type { AddinRoutesOptions } from './addin-routes.types'

/**
 * Serves the built add-in at the origin its manifest names (`https://localhost:41730`). The task
 * pane receives the hub token in a meta tag: only loopback clients with our Host reach this page,
 * other sites cannot read it (no CORS) and a process of the same user could read the token file
 * anyway. The page is never cached, so a new token is picked up on the next load, and it names
 * this build's files, which Word must check again before reusing.
 */
export function addinRoutes({ dir, token, mount = '' }: AddinRoutesOptions): Hono {
  const routes = new Hono()

  routes.get('/taskpane.html', async (c) => {
    const html = await readFile(join(dir, 'taskpane.html'), 'utf8')
    // Without the token the task pane would fail every call, so a build without </head> is an error.
    if (!html.includes('</head>')) throw new Error('taskpane.html has no </head> to put the hub token before')
    c.header('Cache-Control', 'no-store')
    const page = (await versionAssets(html, dir)).replace(
      /<head(\s[^>]*)?>/i,
      (head) => `${head}<script>${HOST_BRIDGE_GUARD}</script>`
    )
    return c.html(page.replace('</head>', `<meta name="stylistic-hub-token" content="${token}"></head>`))
  })
  // serveStatic's onFound runs after the response is built, too late to add a header.
  routes.use('/*', async (c, next) => {
    await next()
    if (c.res.ok) c.res.headers.set('Cache-Control', 'no-cache')
  })
  // serveStatic reads the whole request path, mount included.
  routes.use('/*', serveStatic({ root: dir, rewriteRequestPath: (path) => path.slice(mount.length) }))

  return routes
}
