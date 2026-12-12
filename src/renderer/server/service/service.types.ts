import type { BadgeProps } from '@fluentui/react-components'

/** A service's title, state badge and its two lines of detail. */
export interface ServiceProps {
  title: string
  state: string
  color: NonNullable<BadgeProps['color']>
  lines: [address: string, detail: string]
}
