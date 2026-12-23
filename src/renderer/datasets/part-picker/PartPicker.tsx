import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './part-picker.constants'
import type { PartPickerProps } from './part-picker.types'

/** One button per part of the analysis with how many suggestions it has; the open one is pressed. */
export function PartPicker({ parts, selectedKey, onSelect }: PartPickerProps) {
  const styles = useStyles()
  return (
    <div role="group" aria-label="Part" className={styles.row}>
      {parts.map((part) => {
        const open = part.key === selectedKey
        return (
          <button
            key={part.key}
            type="button"
            aria-pressed={open}
            className={mergeClasses(styles.part, open && styles.open)}
            onClick={() => onSelect(part.key)}
          >
            <span className={mergeClasses(styles.name, open && styles.nameOpen)}>{part.label}</span>
            <span className={styles.count}>
              {part.suggestions.length} {part.suggestions.length === 1 ? 'suggestion' : 'suggestions'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
