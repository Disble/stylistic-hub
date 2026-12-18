import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { fromPeer, local, moduleToken, proofOf, routerOf, shell, token, trusted } from './__tests__/shells'
import type { HttpAppOptions } from './app.types'

/** Scratch folder of the module pages. */
const root = mkdtempSync(join(tmpdir(), 'hub-local-app-'))
/** The add-in at the root, which the local access must not serve. */
const addinDir = join(root, 'addin')
/** The folder of the Word module and of the plugin. */
const wordDir = join(root, 'word')
mkdirSync(addinDir)
mkdirSync(wordDir)
writeFileSync(join(addinDir, 'taskpane.html'), '<html><head></head></html>')
writeFileSync(join(wordDir, 'taskpane.html'), '<html><head></head></html>')
afterAll(() => rmSync(root, { recursive: true, force: true }))

/** A Word module and a plugin that both declared the status scope, so only the access tells them apart. */
const modules: HttpAppOptions['modules'] = [
  { id: 'word-module', dir: wordDir, version: '1.0.0.0', scopes: ['status'] },
  { id: 'stylistic-obsidian', kind: 'obsidian-plugin', dir: wordDir, version: '0.1.0', scopes: ['status'] }
]
/** The plugin's own token. */
const plugin = moduleToken('stylistic-obsidian')
/** The one router both shells mount. */
const router = routerOf(modules)
/** The local shell. */
const localApp = shell(local, { addinDir, modules, router })
/** The trusted HTTPS shell, over the same router. */
const httpsApp = shell(trusted, { addinDir, modules, router })

/** A request to the local access from a loopback peer, with the Host the plugin sends. */
function toLocal(path: string, headers: Record<string, string> = {}, peer = '127.0.0.1') {
  return localApp.request(path, { headers: { host: `127.0.0.1:${local.port}`, ...headers } }, fromPeer(peer))
}
/** The same, to the HTTPS access. */
function toHttps(path: string, headers: Record<string, string> = {}) {
  return httpsApp.request(
    path,
    { headers: { host: `localhost:${trusted.port}`, ...headers } },
    fromPeer('127.0.0.1')
  )
}
/** The Authorization header of a bearer token. */
const bearer = (value: string) => ({ authorization: `Bearer ${value}` })

describe('the local access', () => {
  it.each(['/', '/taskpane.html', '/m/stylistic-obsidian/taskpane.html', '/m/word-module/taskpane.html'])(
    'serves no add-in page or module at %s',
    async (path) => {
      expect((await toLocal(path)).status).toBe(404)
      expect((await toLocal(path, bearer(token))).status).toBe(404)
    }
  )

  it("grants a plugin's token the scopes it declared and nothing else", async () => {
    expect((await toLocal('/api/v1/status', bearer(plugin))).status).toBe(200)
    expect((await toLocal('/api/v1/modules', bearer(plugin))).status).toBe(401)
  })

  it('refuses the hub token and the token of a Word module, whatever scopes it declared', async () => {
    expect((await toLocal('/api/v1/status', bearer(token))).status).toBe(401)
    expect((await toLocal('/api/v1/status', bearer(moduleToken('word-module')))).status).toBe(401)
    expect((await toLocal('/api/v1/status')).status).toBe(401)
  })

  it('sends no CORS header, to a request with an Origin or to its preflight', async () => {
    const origin = { origin: `http://127.0.0.1:${local.port}` }
    const get = await toLocal('/api/v1/status', { ...origin, ...bearer(plugin) })
    const preflight = await localApp.request(
      '/api/v1/status',
      {
        method: 'OPTIONS',
        headers: {
          host: `127.0.0.1:${local.port}`,
          ...origin,
          'access-control-request-method': 'GET',
          'access-control-request-headers': 'authorization'
        }
      },
      fromPeer('127.0.0.1')
    )

    expect(get.headers.get('access-control-allow-origin')).toBeNull()
    expect(preflight.headers.get('access-control-allow-origin')).toBeNull()
    expect(preflight.status).not.toBe(204)
  })

  it('answers to its own Host names and no other', async () => {
    const ok = bearer(plugin)

    expect((await toLocal('/api/v1/status', { ...ok, host: `localhost:${local.port}` })).status).toBe(200)
    expect((await toLocal('/api/v1/status', { ...ok, host: `127.0.0.1:${local.port}` })).status).toBe(200)
    expect((await toLocal('/api/v1/status', { ...ok, host: `evil.example:${local.port}` })).status).toBe(403)
    expect((await toLocal('/api/v1/status', { ...ok, host: `localhost:${trusted.port}` })).status).toBe(403)
  })

  it('refuses a peer that is not loopback', async () => {
    expect((await toLocal('/api/v1/status', bearer(plugin), '192.168.1.20')).status).toBe(403)
    expect((await toLocal('/api/v1/status', bearer(plugin), '::1')).status).toBe(200)
  })
})

describe('the HTTPS access with a plugin module installed', () => {
  it("refuses the plugin's token, and still takes the hub token and a Word module's token", async () => {
    expect((await toHttps('/api/v1/status', bearer(plugin))).status).toBe(401)
    expect((await toHttps('/api/v1/status', bearer(token))).status).toBe(200)
    expect((await toHttps('/api/v1/status', bearer(moduleToken('word-module')))).status).toBe(200)
  })

  it('has no /hub-proof route', async () => {
    const nonce = 'ab'.repeat(16)

    const response = await toHttps(`/hub-proof?module=stylistic-obsidian&nonce=${nonce}`)

    expect(response.status).toBe(404)
    expect(await response.text()).not.toContain(proofOf(plugin, nonce))
  })
})

describe('the two accesses share one API', () => {
  it('answer the same call the same way where both accept the caller', async () => {
    // Only the hub token is accepted by one and not the other, so compare the plugin on the local one with a
    // Word module on HTTPS, both holding the status scope: the one router answers both.
    const viaLocal = await toLocal('/api/v1/status', bearer(plugin))
    const viaHttps = await toHttps('/api/v1/status', bearer(moduleToken('word-module')))

    expect(viaLocal.status).toBe(200)
    expect(await viaLocal.json()).toEqual(await viaHttps.json())
  })
})

describe('/hub-proof', () => {
  const nonce = 'ab'.repeat(16)
  const ask = (
    module: string | undefined,
    sent: string | undefined,
    headers: Record<string, string> = {}
  ) => {
    const query = new URLSearchParams()
    if (module !== undefined) query.set('module', module)
    if (sent !== undefined) query.set('nonce', sent)
    return toLocal(`/hub-proof?${query}`, headers)
  }

  it('answers the HMAC of the nonce keyed by the plugin token, without any token', async () => {
    const response = await ask('stylistic-obsidian', nonce)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ proof: proofOf(plugin, nonce) })
  })

  it('takes a nonce of 32 and of 128 lowercase hex characters', async () => {
    for (const length of [32, 128]) {
      const sent = 'f'.repeat(length)
      const response = await ask('stylistic-obsidian', sent)
      expect(await response.json()).toEqual({ proof: proofOf(plugin, sent) })
    }
  })

  it('answers every other case with the same 401', async () => {
    const refused = await Promise.all([
      ask('unknown-module', nonce),
      ask('word-module', nonce),
      ask(undefined, nonce),
      ask('stylistic-obsidian', undefined),
      ask('stylistic-obsidian', 'ab'.repeat(15)),
      ask('stylistic-obsidian', 'ab'.repeat(65)),
      ask('stylistic-obsidian', 'AB'.repeat(16)),
      ask('stylistic-obsidian', 'zz'.repeat(16)),
      ask('stylistic-obsidian', '')
    ])
    const bodies = await Promise.all(refused.map((response) => response.text()))

    expect(refused.map((response) => response.status)).toEqual(refused.map(() => 401))
    expect(new Set(bodies).size).toBe(1)
    expect(bodies[0]).not.toContain(plugin)
  })

  it('is only reached with our Host and from loopback, like everything on this access', async () => {
    expect((await ask('stylistic-obsidian', nonce, { host: 'evil.example' })).status).toBe(403)
  })
})
