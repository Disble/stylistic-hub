import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  MessageBar,
  MessageBarBody
} from '@fluentui/react-components'
import { Notice } from '../notice'
import { PromptForm } from '../prompt-form'
import type { LoginDialogProps } from './login-dialog.types'

/** Drives one Pi sign-in: shows its notices, asks its questions and reports how it ended. */
export function LoginDialog({ state, onAnswer, onCancel, onClose }: LoginDialogProps) {
  const running = state.status === 'running'
  return (
    <Dialog open modalType="modal">
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Sign in to {state.providerName}</DialogTitle>
          <DialogContent style={{ display: 'grid', gap: 12 }}>
            {state.notices.map((notice, index) => (
              <Notice key={index} notice={notice} />
            ))}
            {state.prompt && <PromptForm key={state.prompt.promptId} {...state.prompt} onAnswer={onAnswer} />}
            {state.error && (
              <MessageBar intent="error">
                <MessageBarBody>{state.error}</MessageBarBody>
              </MessageBar>
            )}
          </DialogContent>
          <DialogActions>
            {running ? <Button onClick={onCancel}>Cancel</Button> : <Button onClick={onClose}>Close</Button>}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}
