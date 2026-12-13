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
    // A spawn that fails (java missing, quarantined or unreadable) emits `error` and no `exit`. Unhandled, it would
    // be an uncaught exception in the main process; reported as an exit, the supervisor's backoff handles it and
    // the analysis goes on without LanguageTool (S9).
    const listeners: ((code: number) => void)[] = []
    let ended = false
    const end = (code: number) => {
      if (ended) return
      ended = true
      log.end()
      for (const listener of listeners) listener(code)
    }
    child.on('exit', (code) => end(code ?? 1))
    child.on('error', (error) => {
      log.write(`${new Date().toISOString()} could not run ${command}: ${error.message}\n`)
      end(1)
    })
    return {
      on: (_event, listener) => void listeners.push(listener),
      kill: () => child.kill()
    }
  }
}

/** One GET of `/v2/languages` on the loopback server: its status code. */
export function languagesRequest(port: number): () => Promise<number> {
  return async () => (await fetch(`http://127.0.0.1:${port}/v2/languages`)).status
}
