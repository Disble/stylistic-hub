// The hub's self-update (odd/tasks/update-engine.md S4, ADR D10): after each verified catalog check, the
// newest `stylistic-hub` entry offered on the hub's channel (odd/tasks/channels.md S1-S4,
// odd/tasks/catalog-auto-update.md S1-S2) and newer than the running hub, or older after a channel switch, is
// downloaded and verified by the engine, served from the loopback feed, and only then handed to electron-updater,
// which re-checks its sha512 and installs it on quit.
import type { HubUpdateStatus } from '../../../shared/bridge'
import { startFeed, type Feed } from '../feed'
import { hubUpdate } from './self-update.helpers'
import type { SelfUpdate, Updater } from './self-update.types'

/**
 * A self-update for a hub running `currentVersion`, installing through `updater`; `onStatus` hears each change of
 * `status()`, so the Library can show it while it happens.
 */
export function createSelfUpdate({
  currentVersion,
  updater,
  onStatus
}: {
  currentVersion: string
  updater: Updater
  onStatus?: (status: HubUpdateStatus) => void
}): SelfUpdate {
  let served: { version: string; feed: Feed } | undefined
  let current: HubUpdateStatus | undefined
  const set = (status: HubUpdateStatus) => {
    current = status
    onStatus?.(status)
  }
  return {
    async onReport(report, engine) {
      if (!report.verified) return { status: 'skipped', reason: 'no_catalog' }
      const { keys } = report.verified
      const choice = hubUpdate(report.verified, await engine.readState(), currentVersion)
      if ('status' in choice) {
        // A served installer the channel no longer offers (a switch back before restarting) must not install on quit.
        if (served) {
          await served.feed.close()
          served = undefined
          updater.cancel()
        }
        set({ state: 'up-to-date' })
        return choice
      }
      const { entry, allowDowngrade } = choice
      const { version } = entry
      if (served?.version === version) return { status: 'skipped', reason: 'already_served' }
      set({ state: 'downloading', version })
      const installer = await engine.stageInstaller(entry, keys)
      if (typeof installer === 'string') {
        set({ state: 'failed', version, reason: installer })
        return { status: 'failed', reason: installer }
      }
      await served?.feed.close()
      served = { version, feed: await startFeed(installer) }
      try {
        await updater.check(served.feed.url, { allowDowngrade })
      } catch (error) {
        // Not served after all: the next report stages (already downloaded, verified again) and retries.
        await served.feed.close()
        served = undefined
        const reason = `updater: ${String(error)}`
        set({ state: 'failed', version, reason })
        return { status: 'failed', reason }
      }
      set({ state: 'ready', version })
      return { status: 'served', version }
    },
    status: () => current,
    restart() {
      if (current?.state !== 'ready') throw new Error('no_update_ready')
      updater.install()
    },
    async stop() {
      await served?.feed.close()
      served = undefined
    }
  }
}
