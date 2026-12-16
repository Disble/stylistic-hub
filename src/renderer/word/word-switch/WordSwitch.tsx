import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import type { WordSwitchProps } from './word-switch.types'

/**
 * Says the Word add-in installed here does not work with this Word and, when the catalog offers the one that
 * does, shows the one button that switches to it.
 */
export function WordSwitch({ offered, switching, error, onSwitch }: WordSwitchProps) {
  return (
    <>
      <MessageBar intent="warning">
        <MessageBarBody>The add-in installed here does not work with this Word.</MessageBarBody>
      </MessageBar>
      {offered && (
        <span>
          <Button appearance="primary" disabled={switching} onClick={onSwitch}>
            {switching ? 'Switching…' : 'Switch to the add-in for this Word'}
          </Button>
        </span>
      )}
      {error && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
    </>
  )
}
