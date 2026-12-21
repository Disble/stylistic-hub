import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  mergeClasses,
  MessageBar,
  MessageBarBody
} from '@fluentui/react-components'
import { useState } from 'react'
import { errorMessage } from '../../hub-state'
import {
  CANCEL,
  CONFIRM,
  NAME,
  TITLE,
  useStartExperimentDialogStyles
} from './start-experiment-dialog.constants'
import { startsFrom } from './start-experiment-dialog.helpers'
import type { StartExperimentDialogProps } from './start-experiment-dialog.types'

/**
 * Names the experiment a recorded suggestion starts from and asks the hub to open it. A blank name never reaches the
 * hub; a refusal keeps the dialog open with its reason, and an experiment opened hands its id on to the screen.
 */
export function StartExperimentDialog({
  opened,
  part,
  suggestion,
  onCancel,
  onStarted
}: StartExperimentDialogProps) {
  const styles = useStartExperimentDialogStyles()
  const [name, setName] = useState('')
  const [error, setError] = useState<string>()
  const [asking, setAsking] = useState(false)
  const trimmed = name.trim()
  const close = () => {
    if (!asking) onCancel()
  }
  const start = () => {
    // Start is disabled while the name is blank or a request is in flight, so a click here always has a trimmed name and no request out.
    setError(undefined)
    setAsking(true)
    window.hub.experiments.open(trimmed, suggestion.id).then(
      (experimentId) => {
        setAsking(false)
        onStarted(experimentId)
      },
      (reason: unknown) => {
        setError(errorMessage(reason))
        setAsking(false)
      }
    )
  }
  return (
    <Dialog open onOpenChange={(_event, data) => !data.open && close()}>
      <DialogSurface className={styles.surface}>
        <DialogBody className={styles.body}>
          <DialogTitle>{TITLE}</DialogTitle>
          <DialogContent className={styles.content}>
            <span className={styles.text}>{startsFrom(suggestion, part, opened)}</span>
            <Field label={{ children: NAME, weight: 'semibold' }} className={styles.field}>
              <Input value={name} autoFocus onChange={(_event, data) => setName(data.value)} />
            </Field>
            {error && (
              <MessageBar intent="error">
                <MessageBarBody>{error}</MessageBarBody>
              </MessageBar>
            )}
          </DialogContent>
          <DialogActions className={styles.actions}>
            <Button appearance="secondary" className={styles.button} disabled={asking} onClick={close}>
              {CANCEL}
            </Button>
            <Button
              appearance="primary"
              className={mergeClasses(styles.button, styles.confirm)}
              disabled={!trimmed || asking}
              onClick={start}
            >
              {CONFIRM}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}
