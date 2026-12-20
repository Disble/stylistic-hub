/** One setting that is on or off: what it is, what it does, and its switch. */
export interface SwitchRowProps {
  title: string
  description: string
  checked: boolean
  /** True while a change is being saved; the switch waits for it. */
  disabled?: boolean
  onChange(checked: boolean): void
}
