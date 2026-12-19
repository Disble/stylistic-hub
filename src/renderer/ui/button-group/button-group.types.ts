/** One choice of a button group. */
interface ButtonGroupOption<Value extends string> {
  value: Value
  label: string
}

/** What a button group takes: its choices, the one in use, what to do on a pick, and the name of the group. */
export interface ButtonGroupProps<Value extends string> {
  options: ButtonGroupOption<Value>[]
  value: Value
  onChange: (value: Value) => void
  'aria-label': string
  /** The height of the buttons: 24px, 30px (the default), or 32px with the text of a regular control, to sit beside one. */
  size?: 'small' | 'medium' | 'large'
}
