import type { BadgeProps } from '@fluentui/react-components'
import type { ServerStatus } from '../../../shared/bridge'

/** How each server state reads, and its badge color. */
export const SERVER_STATE = {
  starting: { label: 'Starting', color: 'informative' },
  running: { label: 'Running', color: 'success' },
  restarting: { label: 'Restarting', color: 'danger' },
  'rolled-back': { label: 'Rolled back', color: 'warning' }
} as const satisfies Record<ServerStatus['state'], { label: string; color: NonNullable<BadgeProps['color']> }>
