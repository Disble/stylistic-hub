import { Switch, useId } from '@fluentui/react-components'
import { DESCRIPTION, useStyles } from './fast-mode-setting.constants'
import type { FastModeSettingProps } from './fast-mode-setting.types'

/** The fast-mode switch, in a box of its own in the header: it applies to every AI step, never to one. */
export function FastModeSetting({ option, onSave }: FastModeSettingProps) {
  const styles = useStyles()
  const labelId = useId('fast-mode-label')
  const descriptionId = useId('fast-mode-description')
  return (
    <section aria-labelledby={labelId} className={styles.box}>
      <div className={styles.row}>
        <span id={labelId} className={styles.label}>
          {option.label}
        </span>
        <Switch
          className={styles.switch}
          indicator={{ className: styles.indicator }}
          aria-labelledby={labelId}
          aria-describedby={descriptionId}
          checked={option.value}
          disabled={!option.supported}
          onChange={(_event, data) => onSave(data.checked)}
        />
      </div>
      <span id={descriptionId} className={styles.description}>
        {DESCRIPTION}
      </span>
    </section>
  )
}
