import { Switch } from '@fluentui/react-components'
import type { OptionControlProps } from '../option-controls.types'
import { useStyles } from './toggles-control.constants'

/** One switch per group of checks; each change saves the whole record. */
export function TogglesControl({ option, onSave }: OptionControlProps<'toggles'>) {
  const styles = useStyles()
  return (
    <fieldset className={styles.control}>
      <legend className={styles.legend}>{option.label}</legend>
      {option.groups.map((group) => (
        <Switch
          key={group.id}
          label={group.label}
          checked={option.value[group.id] ?? false}
          onChange={(_event, data) => onSave({ ...option.value, [group.id]: data.checked })}
        />
      ))}
    </fieldset>
  )
}
