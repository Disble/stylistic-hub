import { waitUntilHealthy } from '../health-check'
import { createSupervisor, type Supervisor } from '../supervisor'
import { BACKOFF_MS, HEAP_ARGUMENT, LANGUAGETOOL_IDLE_MS } from './languagetool-host.constants'
import { spawnLogged } from './languagetool-host.helpers'
import type { LanguageToolHost, LanguageToolHostOptions } from './languagetool-host.types'

/**
 * Runs the LanguageTool server the download installed as a supervised child of the main process, only while an
 * analysis wants it: `want` starts it, and it stops after `idleMs` without one. The server binds loopback only,
 * since `--public` is never passed. When it cannot run (the port is taken, the download is not ready) the
 * analysis goes on without it (odd/tasks/static-checks.md S9).
 */
export function createLanguageToolHost({
  paths,
  port,
  logFile,
  idleMs = LANGUAGETOOL_IDLE_MS,
  spawn = spawnLogged(logFile),
  request,
  log = () => undefined
}: LanguageToolHostOptions): LanguageToolHost {
  let supervisor: Supervisor | undefined
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  let starting: Promise<void> | undefined
  /** Bumped by `stop`, so a `want` that was reading the paths starts nothing afterwards. */
  let epoch = 0
  /** Set by `stop`; no `want` starts the server afterwards. */
  let stopped = false

  const halt = () => {
    clearTimeout(idleTimer)
    idleTimer = undefined
    supervisor?.stop()
    supervisor = undefined
  }

  const begin = async () => {
    const requested = epoch
    const found = await paths()
    if (!found || requested !== epoch) return
    supervisor = createSupervisor({
      spawn: () =>
        spawn(
          found.java,
          [
            HEAP_ARGUMENT,
            '-cp',
            'languagetool-server.jar',
            'org.languagetool.server.HTTPServer',
            '--port',
            String(port)
          ],
          { cwd: found.languageTool }
        ),
      backoffMs: BACKOFF_MS,
      onExit: ({ code, restartInMs }) =>
        log(`languagetool exited with code ${code}; restarting in ${restartInMs} ms`)
    })
    supervisor.start()
    if (request)
      void waitUntilHealthy({ request, log }).then((healthy) => {
        if (healthy) log(`languagetool listening on 127.0.0.1:${port}`)
      })
  }

  return {
    async want() {
      // `stop` is final: it runs at quit, and nothing may start java after it.
      if (stopped) return
      if (!supervisor) {
        starting ??= begin().finally(() => (starting = undefined))
        await starting
      }
      if (!supervisor) return
      clearTimeout(idleTimer)
      idleTimer = setTimeout(halt, idleMs)
    },
    stop() {
      stopped = true
      epoch += 1
      halt()
    }
  }
}
