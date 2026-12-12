import type { FluentIcon } from '@fluentui/react-icons'
import type { ReactNode } from 'react'
import type { Detail } from '../../ui/layout'

/** What a component card shows: its identity, state badge, facts and actions. */
export interface ComponentCardProps {
  title: string
  caption: string
  icon: FluentIcon
  iconClass: string
  badge: ReactNode
  details: Detail[]
  action: ReactNode
}
