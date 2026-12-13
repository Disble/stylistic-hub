import { MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { FastModeSwitch } from '../../../provider/fast-mode-switch'
import { useFastMode } from '../../../provider/use-fast-mode'
import { FAST_MODE_SCOPE, useStyles } from './fast-mode-control.constants'
import type { FastModeControlProps } from './fast-mode-control.types'

/** The hub's one fast-mode switch, shown in the panel of each AI step, with the line that says it is not per step. */
export function FastModeControl({ model }: FastModeControlProps) {
  const styles = useStyles()
  const fast = useFastMode(model)
  if (!fast.state) return null
  return (
    <div className={styles.control}>
      <FastModeSwitch state={fast.state} saving={fast.saving} onChange={(on) => void fast.toggle(on)} />
      <Text as="p" className={styles.scope}>
        {FAST_MODE_SCOPE}
      </Text>
      {fast.error && (
        <MessageBar intent="error">
          <MessageBarBody>{fast.error}</MessageBarBody>
        </MessageBar>
      )}
    </div>
  )
}
