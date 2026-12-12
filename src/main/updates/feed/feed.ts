// The loopback feed of the hub's self-update (odd/tasks/update-engine.md S4, ADR D10): a node:http server on
// 127.0.0.1 and a random port that serves exactly `latest.yml` and the verified installer, for electron-updater's
// generic provider. The sha512 in latest.yml is computed from the same bytes whose sha256 and size are checked
// again against the signed component.json here; electron-updater re-checks that sha512 on what it downloads, so
// a file swapped after this check fails there instead of being installed.
import { createReadStream } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { basename } from 'node:path'
import { latestYml } from './feed.helpers'
import type { Feed, StagedInstaller } from './feed.types'

/** Starts the feed of a verified installer; rejects when the file is not the one component.json pins. */
export async function startFeed(installer: StagedInstaller): Promise<Feed> {
  const yml = await latestYml(installer)
  const installerPath = `/${basename(installer.file)}`
  const server: Server = createServer((request, response) => {
    const { pathname } = new URL(String(request.url), 'http://127.0.0.1')
    if (request.method === 'GET' && pathname === '/latest.yml') {
      response.writeHead(200, { 'Content-Type': 'text/yaml' }).end(yml)
    } else if (request.method === 'GET' && pathname === installerPath) {
      response.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': installer.component.size
      })
      createReadStream(installer.file).pipe(response)
    } else {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}/`,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections()
        server.close(() => resolve())
      })
  }
}
