import { Button, Switch, useId } from '@fluentui/react-components'
import type { OptionControlProps } from '../option-controls.types'
import { RESTORE, useStyles } from './toggles-control.constants'
import { switchesOf } from './toggles-control.helpers'

/** One switch per group of checks, each saving the whole record; Restore goes back to the recommended settings. */
export function TogglesControl({ option, onSave }: OptionControlProps<'toggles'>) {
  const styles = useStyles()
  const id = useId('toggle')
  const { rows, current, defaults, atDefaults } = switchesOf(option)
  return (
    <div className={styles.control}>
      <div role="group" aria-label={option.label} className={styles.list}>
        {rows.map((group) => (
          <div key={group.id} className={styles.row}>
            <div>
              <div id={`${id}-label-${group.id}`} className={styles.label}>
                {group.label}
              </div>
              <div id={`${id}-description-${group.id}`} className={styles.description}>
                {group.description}
              </div>
            </div>
            <Switch
              className={styles.switch}
              aria-labelledby={`${id}-label-${group.id}`}
              aria-describedby={`${id}-description-${group.id}`}
              checked={group.on}
              onChange={(_event, data) => onSave({ ...current, [group.id]: data.checked })}
            />
          </div>
        ))}
      </div>
      <Button disabled={atDefaults} className={styles.restore} onClick={() => onSave(defaults)}>
        {RESTORE}
      </Button>
    </div>
  )
}
