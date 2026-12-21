/** One tab of the shared strip: the value the screen switches on and the label the author reads. */
type ViewTab<T extends string> = readonly [value: T, label: string]

/** What the shared tab strip needs: its labels, the selected value, what picking one does and its class. */
export interface ViewTabsProps<T extends string> {
  tabs: readonly ViewTab<T>[]
  selected: T
  onSelect: (value: T) => void
  className: string
}
