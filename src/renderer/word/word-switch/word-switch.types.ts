/** What the switch notice needs: whether the other add-in is offered, and the switch in flight. */
export interface WordSwitchProps {
  offered: boolean
  switching: boolean
  error: string | undefined
  onSwitch: (() => void) | undefined
}
