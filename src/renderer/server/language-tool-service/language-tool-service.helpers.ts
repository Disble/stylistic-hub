import type { BadgeProps } from '@fluentui/react-components'
import type { LanguageToolStatus } from '../../../shared/bridge'
import { NOT_DOWNLOADED } from './language-tool-service.constants'

/** The badge of a download state; `undefined` (not read yet) reads as not downloaded. */
export function badge(status: LanguageToolStatus | undefined): {
  label: string
  color: NonNullable<BadgeProps['color']>
} {
  switch (status?.state) {
    case 'downloading':
      return {
        label: `Downloading ${Math.round((status.receivedBytes / status.totalBytes) * 100)}%`,
        color: 'brand'
      }
    case 'ready':
      return { label: 'Ready', color: 'success' }
    case 'failed':
      return { label: 'Failed', color: 'danger' }
    default:
      return NOT_DOWNLOADED
  }
}
