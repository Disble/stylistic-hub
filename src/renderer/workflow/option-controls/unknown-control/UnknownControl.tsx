import { Text } from '@fluentui/react-components'
import type { OptionControlProps } from '../option-controls.types'
import { UPDATE_HUB, useStyles } from './unknown-control.constants'

/** An option of a kind a newer server added: shown by its label, not edited. */
export function UnknownControl({ option }: OptionControlProps<'unknown'>) {
  const styles = useStyles()
  return (
    <div className={styles.control}>
      <Text weight="semibold">{option.label}</Text>
      <Text className={styles.muted}>{UPDATE_HUB}</Text>
    </div>
  )
}
