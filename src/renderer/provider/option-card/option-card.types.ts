import type { FluentIcon } from '@fluentui/react-icons'
import type { ReactNode } from 'react'

/** A connection option: its title, icon, one line on what it does, and its controls. */
export interface OptionCardProps {
  title: string
  icon: FluentIcon
  body: string
  children: ReactNode
}
