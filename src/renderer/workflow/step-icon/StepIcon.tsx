import { pictureOf } from './step-icon.helpers'
import type { StepIconProps } from './step-icon.types'

/** The picture a server-sent icon name stands for; decorative, since the card's title names the step. */
export function StepIcon({ name }: StepIconProps) {
  const { key, Icon } = pictureOf(name)
  return <Icon aria-hidden data-icon={key} />
}
