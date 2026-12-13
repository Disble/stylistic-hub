import { Switch, useId } from '@fluentui/react-components'
import type { OptionControlProps } from '../option-controls.types'
import { useStyles } from './fast-mode-control.constants'

/** The switch for the faster tier of the provider; its change saves the whole value of the option. */
export function FastModeControl({ option, onSave }: OptionControlProps<'fastMode'>) {
  const styles = useStyles()
  const labelId = useId('fast-mode-label')
  const descriptionId = useId('fast-mode-description')
  return (
    <div className={styles.control}>
      <div>
        <div id={labelId} className={styles.label}>
          {option.label}
        </div>
        <div id={descriptionId} className={styles.description}>
          {option.description}
        </div>
      </div>
      <Switch
        className={styles.switch}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        checked={option.value}
        disabled={!option.supported}
        onChange={(_event, data) => onSave(data.checked)}
      />
    </div>
  )
}
