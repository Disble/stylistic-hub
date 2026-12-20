import { Switch, useId } from '@fluentui/react-components'
import { STATE_LABEL, useStyles } from './switch-row.constants'
import type { SwitchRowProps } from './switch-row.types'

/** A row of a settings list: the setting's title and description, and an On/Off switch named by the title. */
export function SwitchRow({ title, description, checked, disabled, onChange }: SwitchRowProps) {
  const styles = useStyles()
  const id = useId('switch-row')
  return (
    <div className={styles.row}>
      <div>
        <div id={`${id}-title`} className={styles.title}>
          {title}
        </div>
        <div id={`${id}-description`} className={styles.description}>
          {description}
        </div>
      </div>
      <Switch
        className={styles.switch}
        labelPosition="before"
        label={checked ? STATE_LABEL.on : STATE_LABEL.off}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        checked={checked}
        disabled={disabled}
        onChange={(_event, data) => onChange(data.checked)}
      />
    </div>
  )
}
