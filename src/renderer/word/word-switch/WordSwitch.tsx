import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useStyles } from './word-switch.constants'
import type { WordSwitchProps } from './word-switch.types'

/**
 * Says the Word add-in installed here does not work with this Word and, when the catalog offers the one that
 * does, shows the one button that switches to it.
 */
export function WordSwitch({ offered, switching, error, onSwitch }: WordSwitchProps) {
  const styles = useStyles()
  return (
    <>
      <div className={styles.notice}>
        <MessageBar intent="warning">
          <MessageBarBody>The add-in installed here does not work with this Word.</MessageBarBody>
        </MessageBar>
      </div>
      {offered && (
        <span>
          <Button appearance="primary" disabled={switching} onClick={onSwitch}>
            {switching ? 'Switching…' : 'Switch to the add-in for this Word'}
          </Button>
        </span>
      )}
      {error && (
        <div className={styles.notice}>
          <MessageBar intent="error" role="alert">
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        </div>
      )}
    </>
  )
}
