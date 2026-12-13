// Second half of `bun run build:server` (docs/signed-releases.md): after vite has bundled the backend into
// out/server/entry.js, copies the hub's package.json, bun.lock and bunfig.toml beside it unchanged and installs the
// production dependencies from that lockfile, so the externals the bundle imports (`@earendil-works/*`) and
// their whole dependency closure resolve to the versions the hub was tested with, on every release.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SERVER_DIR, SERVER_INSTALL_FILES, WORKSPACES_DIR } from './build-server/build-server.constants'

/** Installs the production dependencies beside the bundled server, from the hub's lockfile. */
export function buildServer(): void {
  for (const file of SERVER_INSTALL_FILES) copyFileSync(file, join(SERVER_DIR, file))
  // bun.lock names every workspace, and a frozen install refuses one missing on disk even when, like
  // stylistic-lint, it is a bundled devDependency the production install skips. Its manifest is enough.
  for (const workspace of existsSync(WORKSPACES_DIR) ? readdirSync(WORKSPACES_DIR) : []) {
    const manifest = join(WORKSPACES_DIR, workspace, 'package.json')
    if (!existsSync(manifest)) continue
    mkdirSync(join(SERVER_DIR, WORKSPACES_DIR, workspace), { recursive: true })
    copyFileSync(manifest, join(SERVER_DIR, manifest))
  }
  // Only the hub's own dependencies: a workspace's go into entry.js with it.
  const { name } = JSON.parse(readFileSync('package.json', 'utf8')) as { name: string }
  const install = ['install', '--production', '--frozen-lockfile', '--ignore-scripts', '--filter', name]
  // The running Bun itself, not whatever `bun` comes first on PATH.
  execFileSync(process.execPath, install, {
    cwd: SERVER_DIR,
    stdio: 'inherit'
  })
}

buildServer()
