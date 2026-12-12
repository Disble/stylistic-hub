import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { FastModeSwitch } from '../fast-mode-switch'
import { useFastMode } from '../use-fast-mode'
import type { FastModeSectionProps } from './fast-mode-section.types'

/** The fast-mode switch of the Provider screen: nothing on a server that has none, the reason when a save fails. */
export function FastModeSection({ model }: FastModeSectionProps) {
  const fast = useFastMode(model)
  return (
    <>
      {fast.state && (
        <FastModeSwitch state={fast.state} saving={fast.saving} onChange={(on) => void fast.toggle(on)} />
      )}
      {fast.error && (
        <MessageBar intent="error">
          <MessageBarBody>{fast.error}</MessageBarBody>
        </MessageBar>
      )}
    </>
  )
}
