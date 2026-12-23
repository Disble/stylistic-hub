import type { RecordedPart } from '../recorded-parts'

/** What the row of parts needs: the parts, the one open, and what picking another does. */
export interface PartPickerProps {
  parts: RecordedPart[]
  selectedKey: string
  onSelect: (key: string) => void
}
