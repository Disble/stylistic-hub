import type { ComponentType } from 'react'
import { OPTION_CONTROLS } from './option-controls.constants'
import type { OptionControlProps } from './option-controls.types'

/** The control for the kind of an option; a kind the registry lacks (from a newer server) gets the `unknown` control. */
export function OptionControl(props: OptionControlProps) {
  // One cast: the registry pairs each kind with its control, which the union of kinds cannot express.
  const Control = (OPTION_CONTROLS[props.option.kind] ??
    OPTION_CONTROLS.unknown) as ComponentType<OptionControlProps>
  return <Control {...props} />
}
