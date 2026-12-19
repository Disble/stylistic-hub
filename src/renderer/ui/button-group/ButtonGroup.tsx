import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './button-group.constants'
import type { ButtonGroupProps } from './button-group.types'

/** A group of buttons that stand for one choice: `aria-pressed` on the one in use, which is drawn dark. */
export function ButtonGroup<Value extends string>({
  options,
  value,
  onChange,
  size = 'medium',
  ...rest
}: ButtonGroupProps<Value>) {
  const styles = useStyles()
  return (
    <div role="group" aria-label={rest['aria-label']} className={styles.group}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          className={mergeClasses(
            styles.option,
            size === 'small' && styles.small,
            size === 'large' && styles.large,
            value === option.value && styles.pressed
          )}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
