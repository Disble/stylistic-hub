import type { FluentIcon } from '@fluentui/react-icons'
import type { Screen } from '../../hub-state'

/** What to do next, for each setup step that is not done yet. */
export interface NextStep {
  title: string
  body: string
  action: string
  screen: Screen
  icon: FluentIcon
}
