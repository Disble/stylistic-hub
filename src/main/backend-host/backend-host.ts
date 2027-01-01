import { createWriteStream, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { utilityProcess } from 'electron'
import type { ModuleBackend } from '../module-switch'
import type { ServerBackend } from '../server-switch'
import { createSupervisor, type Supervisor } from '../supervisor'
import { waitForListen } from './backend-host.helpers'
import { BACKOFF_MS, BUILT_IN_ENTRY, CRASH_LOOP_EXITS } from './backend-host.constants'
import type { BackendOptions } from './backend-host.types'

/**
 * Runs the backend in its own utility process and restarts it if it crashes. Nothing runs until `startFrom`
 * names the entry to fork; the arguments and environment are the same for every entry, so older servers start
 * (they ignore `STYLISTIC_MODULES`, the modules to serve, which `setModules` sets for the next start,
 * `STYLISTIC_LANGUAGETOOL_URL`, where the static checks' server listens, `STYLISTIC_DLEXA_PATH`, the
 * specialist source executable, and `STYLISTIC_EXA_KEY_FILE`, the author's optional Exa key file).
 */
export function createBackend({
  certificatesDir,
  database,
  piDir,
  port,
  token,
  addinDir,
  logFile,
  languageToolUrl,
  dlexaPath,
  exaKeyFile,
  status,
  onCrashLoop,
  onMessage,
  listening = waitForListen
}: BackendOptions): Supervisor & Pick<ServerBackend, 'startFrom'> & Pick<ModuleBackend, 'setModules'> {
  mkdirSync(dirname(logFile), { recursive: true })
  const log = createWriteStream(logFile, { flags: 'a' })
  let entry = BUILT_IN_ENTRY
  /** `STYLISTIC_MODULES` for the next start (module-switch.ts); undefined leaves the variable out. */
  let modules: string | undefined
  const supervisor = createSupervisor({
    spawn: () => {
      const child = utilityProcess.fork(
        entry,
        [
          `--certs=${certificatesDir}`,
          `--db=${database}`,
          `--pi=${piDir}`,
          `--port=${port}`,
          ...(addinDir ? [`--addin=${addinDir}`] : [])
        ],
        {
          serviceName: 'stylistic-backend',
          stdio: 'pipe',
          env: {
            ...process.env,
            STYLISTIC_HUB_TOKEN: token,
            ...(modules ? { STYLISTIC_MODULES: modules } : {}),
            ...(languageToolUrl ? { STYLISTIC_LANGUAGETOOL_URL: languageToolUrl } : {}),
            ...(dlexaPath ? { STYLISTIC_DLEXA_PATH: dlexaPath } : {}),
            STYLISTIC_EXA_KEY_FILE: exaKeyFile
          }
        }
      )
      // Kept on the console too, for development.
      child.stdout?.on('data', (chunk: Buffer) => (log.write(chunk), process.stdout.write(chunk)))
      child.stderr?.on('data', (chunk: Buffer) => (log.write(chunk), process.stderr.write(chunk)))
      if (onMessage) child.on('message', onMessage)
      // `running` means it answers: the screens ask as soon as they see it, and a process that is forked but
      // still loading refuses them (measured: about a second, which each screen then waited out in retries).
      const exited = new AbortController()
      child.on('exit', () => exited.abort())
      void listening(port, exited.signal).then((up) => up && status.started())
      return child
    },
    backoffMs: BACKOFF_MS,
    crashLoop: { exits: CRASH_LOOP_EXITS, onCrashLoop },
    onExit: (exit) => {
      const line = `backend exited with code ${exit.code}; restarting in ${exit.restartInMs} ms`
      console.warn(line)
      log.write(`${new Date().toISOString()} ${line}\n`)
      status.exited(exit)
    }
  })
  return {
    ...supervisor,
    setModules(value) {
      modules = value
    },
    async startFrom(next) {
      entry = next
      await supervisor.halt()
      supervisor.start()
    }
  }
}
