import type { FluentIcon } from '@fluentui/react-icons'
import { GENERIC_ICON, GENERIC_ICON_NAME, STEP_ICONS } from './step-icon.constants'

/** The drawing for an icon name, and the name it goes by: the generic one for a name this hub does not know. */
export function pictureOf(name: string | undefined): { key: string; Icon: FluentIcon } {
  const Icon = name === undefined ? undefined : STEP_ICONS.get(name)
  return Icon && name !== undefined ? { key: name, Icon } : { key: GENERIC_ICON_NAME, Icon: GENERIC_ICON }
}
