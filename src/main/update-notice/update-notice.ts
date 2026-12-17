import type { HubUpdateStatus } from '../../shared/bridge'
import type { UpdateNotifierDeps } from './update-notice.types'
import { PLAIN_TOOLTIP } from './update-notice.constants'

/** What the tray shows for the hub's update status: the icon with the update dot, and the tooltip. */
export function trayLook(update: HubUpdateStatus | undefined): { updateIcon: boolean; tooltip: string } {
  if (update?.state !== 'ready') return { updateIcon: false, tooltip: PLAIN_TOOLTIP }
  return { updateIcon: true, tooltip: `${PLAIN_TOOLTIP}: update ready, restart to install ${update.version}` }
}

/**
 * Returns the handler of the hub's update status: it shows one notification the first time each version is ready
 * during this run of the hub, and none where the system does not support them.
 */
export function createUpdateNotifier({
  supported,
  notify,
  showWindow
}: UpdateNotifierDeps): (update: HubUpdateStatus | undefined) => void {
  const notified = new Set<string>()
  return (update) => {
    if (update?.state !== 'ready' || notified.has(update.version) || !supported()) return
    notified.add(update.version)
    notify({
      title: `Stylistic Hub ${update.version} is ready`,
      body: 'Restart the hub to install it.',
      onClick: showWindow
    })
  }
}
