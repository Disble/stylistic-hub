import { spawn } from 'node:child_process'
import { createWriteStream, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import type { SpawnServer } from './languagetool-host.types'

/** Runs the server hidden, its output appended to `logFile`. */
export function spawnLogged(logFile: string): SpawnServer {
  return (command, args, { cwd }) => {
    mkdirSync(dirname(logFile), { recursive: true })
    const log = createWriteStream(logFile, { flags: 'a' })
    const child = spawn(command, args, { cwd, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    child.stdout.pipe(log, { end: false })
    child.stderr.pipe(log, { end: false })
    child.on('exit', () => log.end())
    return {
      on: (_event, listener) => child.on('exit', (code) => listener(code ?? 1)),
      kill: () => child.kill()
    }
  }
}

/** One GET of `/v2/languages` on the loopback server: its status code. */
export function languagesRequest(port: number): () => Promise<number> {
  return async () => (await fetch(`http://127.0.0.1:${port}/v2/languages`)).status
}
