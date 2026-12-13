import { Switch, Text, useId } from '@fluentui/react-components'
import {
  FAST_MODE_LABEL,
  FAST_MODE_SUPPORTED,
  FAST_MODE_UNSUPPORTED,
  useStyles
} from './fast-mode-switch.constants'
import type { FastModeSwitchProps } from './fast-mode-switch.types'

/** One switch for the faster tier of the provider, with what it means for the model in use. */
export function FastModeSwitch({ state, saving, onChange }: FastModeSwitchProps) {
  const styles = useStyles()
  const hintId = useId('fast-mode-hint')
  return (
    <div>
      <Switch
        label={FAST_MODE_LABEL}
        checked={state.enabled}
        disabled={saving}
        aria-describedby={hintId}
        onChange={(_event, data) => onChange(data.checked)}
      />
      <Text as="p" id={hintId} className={styles.hint}>
        {state.supported ? FAST_MODE_SUPPORTED : FAST_MODE_UNSUPPORTED}
      </Text>
    </div>
  )
}
