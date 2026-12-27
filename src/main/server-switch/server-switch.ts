// Which server the hub runs, and the rollback when a server version fails (odd/tasks/update-engine.md S3,
// ADR D6, D7): `--server <dir>` in development, else the current server component, else the built-in backend.
// After a start from a component the health check must pass; a failed check or a crash loop marks the version
// bad and goes back to the previous one, restoring the database backup only when a contract step was crossed.
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { CheckReport, UpdateEngine } from '../updates/engine'
import { readInstalled } from '../updates/install'
import type { ComponentState } from '../updates/state'
import { ENTRY, SERVER_ID } from './server-switch.constants'
import { rollbackData, schemaHoldOf } from './server-switch.helpers'
import type { ServerBackend, ServerTarget, SwitchStatus } from './server-switch.types'

/** The absolute directory after `--server`, if an unpackaged hub was started with one (development only). */
export function serverDirFlag(argv: readonly string[], packaged: boolean): string | undefined {
  const index = argv.indexOf('--server')
  const dir = index === -1 ? undefined : argv[index + 1]
  return packaged || !dir ? undefined : resolve(dir)
}

/** `--server <dir>`, else the current component when it is not bad and has its entry file, else the built-in. */
export function resolveServerTarget({
  devServerDir,
  componentsRoot,
  builtIn,
  server
}: {
  devServerDir?: string | undefined
  componentsRoot: string
  builtIn: { entry: string; version: string }
  server: ComponentState | undefined
}): ServerTarget {
  if (devServerDir) return { entry: join(devServerDir, ENTRY), component: null, version: 'development' }
  const current = server?.current
  if (current && !server.bad.includes(current)) {
    const entry = join(componentsRoot, SERVER_ID, current, ENTRY)
    if (existsSync(entry)) return { entry, component: current, version: current }
  }
  return { ...builtIn, component: null }
}

/** Runs the server from the right entry and rolls a failing server component back. */
export function createServerSwitch({
  engine,
  componentsRoot,
  database,
  builtIn,
  devServerDir,
  backend,
  healthy,
  status,
  log = console.warn
}: {
  engine: Pick<UpdateEngine, 'readState' | 'markBad' | 'setCurrent'>
  componentsRoot: string
  database: string
  builtIn: { entry: string; version: string }
  devServerDir?: string | undefined
  backend: ServerBackend
  /** Waits for the server's health check: true when it answered in time. */
  healthy: () => Promise<boolean>
  status: SwitchStatus
  log?: (message: string) => void
}) {
  let target: ServerTarget | undefined
  /** Bumped on every start and rollback, so a late health result of an older start is ignored. */
  let generation = 0
  let rollingBack = false
  /** A rollback was refused: the server stays stopped until a newer component is installed. */
  let refused = false
  /** A component's health check is running: a restart now would cut it short and fail a healthy version. */
  let checking = false
  /** The restart asked while `checking`, run once the check passes or the component keeps running. */
  let heldRestart: (() => void) | undefined

  /** Ends a check: runs the held restart when the same backend keeps running, else drops it. */
  const endCheck = (backendKept: boolean) => {
    checking = false
    const restart = heldRestart
    heldRestart = undefined
    if (backendKept) restart?.()
  }

  /** The target for the current state; an unreadable state.json must not keep the server from starting. */
  const currentTarget = async () => {
    const server = await engine.readState().then(
      (state) => state.components[SERVER_ID],
      (error: unknown) => void log(`cannot read the update state: ${String(error)}`)
    )
    return resolveServerTarget({ devServerDir, componentsRoot, builtIn, server })
  }

  /**
   * Starts `next`; a component must then pass its health check or it is rolled back. A `resumed` component, the one
   * the hub ran before it started again, only gets the reason: it already passed its check when it was switched in,
   * so a miss right after the hub starts says more about that start than about the version, and marking it bad
   * would keep a working server out for good. A resumed server that really fails still crash-loops into a rollback.
   */
  const launch = async (next: ServerTarget, resumed = false): Promise<void> => {
    generation += 1
    const run = generation
    // An older check is now late: the backend started below serves what its held restart was for.
    endCheck(false)
    target = next
    refused = false
    status.setVersion(next.version)
    await backend.startFrom(next.entry)
    // A newer launch replaced this one while its backend started: that launch owns the check (and the hold).
    if (next.component === null || run !== generation) return
    checking = true
    const component = next.component
    const ok = await healthy().catch((error: unknown) => {
      log(`server ${component} health check threw: ${String(error)}`)
      return false
    })
    if (run !== generation) return
    // A rollback owns the backend now; drop the hold so a failed rollback cannot leave restarts held for good.
    if (rollingBack) return endCheck(false)
    if (ok) return endCheck(true)
    if (resumed) {
      log(
        `server ${next.component} did not answer its health check after the hub started, so it is not marked bad`
      )
      status.setReason(
        `Server ${next.component} did not answer its health check after the hub started; it keeps running, and ` +
          'the hub checks it again at its next start.'
      )
      return endCheck(true)
    }
    endCheck(false)
    await rollBack(next.component, 'health_check_failed')
  }

  /**
   * Goes back to the installed `previous` version, applying the data rule: its target, or undefined when the rollback
   * is refused (no readable backup), which leaves the server stopped.
   */
  const goBackTo = async (previous: string, what: string): Promise<ServerTarget | undefined> => {
    const schema = (await readInstalled(componentsRoot, SERVER_ID, previous)).component.provides[
      'schemaVersion'
    ]
    const data = rollbackData(database, typeof schema === 'number' ? schema : 0)
    if (data === 'refused') {
      refused = true
      status.rollbackRefused(
        `${what}; the hub cannot go back to ${previous} because no readable backup of the database ` +
          'from before the upgrade exists. The server is stopped.'
      )
      return undefined
    }
    const restored = data === 'kept' ? undefined : data.restored
    await engine.setCurrent(SERVER_ID, previous, restored ? `writes_since_upgrade_lost: ${restored}` : null)
    const lost = restored
      ? ` The database was restored from its backup ${restored}, so the changes made since then were lost.`
      : ''
    status.rolledBack(`${what}; the hub went back to ${previous}.${lost}`)
    return {
      entry: join(componentsRoot, SERVER_ID, previous, ENTRY),
      component: previous,
      version: previous
    }
  }

  /** Marks `failed` bad and goes back to the previous version (or the built-in backend), applying the data rule. */
  const rollBack = async (failed: string, reason: 'health_check_failed' | 'crash_loop'): Promise<void> => {
    rollingBack = true
    generation += 1
    // The rollback starts a backend of its own, which serves what a held restart was for.
    endCheck(false)
    const what = `Server ${failed} ${reason === 'crash_loop' ? 'kept crashing' : 'failed its health check'}`
    let next: ServerTarget
    try {
      await backend.halt()
      await engine.markBad(SERVER_ID, failed, reason)
      const server = (await engine.readState()).components[SERVER_ID]
      const previous = server?.previous
      if (!previous || server.bad.includes(previous)) {
        status.rolledBack(`${what}; no earlier version is installed, so the built-in server runs.`)
        next = { ...builtIn, component: null }
      } else {
        const back = await goBackTo(previous, what)
        if (!back) return
        next = back
      }
    } catch (error) {
      log(`server rollback failed: ${String(error)}`)
      status.rolledBack(`${what}; the rollback failed: ${String(error)}`)
      return
    } finally {
      rollingBack = false
    }
    await launch(next)
  }

  return {
    /**
     * Starts the backend from the resolved target. At hub start the target is `resumed`: a missed health check is
     * reported, not held against the version (see `launch`).
     */
    start: async ({ resumed = false }: { resumed?: boolean } = {}) => launch(await currentTarget(), resumed),
    /** Runs `restart` now, or holds it until the running health check ends, so it cannot cut the check short. */
    requestRestart(restart: () => void): void {
      if (checking) heldRestart = restart
      else restart()
    },
    /**
     * After a catalog check: shows why a server install was held by the schema guard (odd/tasks/channels.md S2),
     * then moves to the newly resolved target when it changed.
     */
    async refresh(report?: Pick<CheckReport, 'installs'>) {
      const held = schemaHoldOf(report)
      if (held) status.setReason(`The server ${held}.`)
      if (rollingBack || !target) return
      const next = await currentTarget()
      // A rollback (a crash loop) may have begun while the state was read: it picks the backend, not this refresh.
      if (rollingBack) return
      if (next.entry === target?.entry || (refused && next.component === null)) return
      await launch(next)
    },
    /**
     * False while a rollback runs, so the Server screen's Restart cannot start a backend over the restore, and after
     * a refused one, which leaves the server stopped until a newer component is installed.
     */
    restartAllowed: (): boolean => !rollingBack && !refused,
    /** The supervisor's crash-loop handler: true when the switch takes over with a rollback. */
    crashLoop(): boolean {
      if (rollingBack) return true
      const failed = target?.component
      if (!failed) {
        status.setReason('The server keeps crashing and there is no earlier version to go back to.')
        return false
      }
      void rollBack(failed, 'crash_loop')
      return true
    }
  }
}
