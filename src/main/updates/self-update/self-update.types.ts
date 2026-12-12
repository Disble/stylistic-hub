import type { HubUpdateStatus } from '../../../shared/bridge'
import type { CheckReport, UpdateEngine } from '../engine'

/**
 * What self-update needs from electron-updater: check the feed at `url`, download, and install on quit;
 * `allowDowngrade` only when the served version is older, after a channel switch (S2).
 */
export interface Updater {
  check(url: string, options: { allowDowngrade: boolean }): Promise<void>
  /** Withdraws the downloaded installer from install on quit: the hub's channel no longer offers it. */
  cancel(): void
  /** Quits the hub now and runs the downloaded installer, which starts the hub again. */
  install(): void
}

/** What one report led to. */
type SelfUpdateOutcome =
  { status: 'served'; version: string } | { status: 'skipped' | 'failed'; reason: string }

/** The self-update the wiring drives with each check report. */
export interface SelfUpdate {
  onReport(
    report: CheckReport,
    engine: Pick<UpdateEngine, 'stageInstaller' | 'readState'>
  ): Promise<SelfUpdateOutcome>
  /** Where the hub's own update stands, for the Library; undefined before the first verified catalog. */
  status(): HubUpdateStatus | undefined
  /** Quits and installs the `ready` version now; throws `no_update_ready` when there is none. */
  restart(): void
  /** Stops the feed. */
  stop(): Promise<void>
}
