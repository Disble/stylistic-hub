import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle
} from '@fluentui/react-components'
import { joinTitles } from '../model-breakdown'
import type { ConfirmModelDialogProps } from './confirm-model-dialog.types'

/** Confirms that one model replaces the models the writer picked for single AI steps. */
export function ConfirmModelDialog({ model, steps, onKeep, onConfirm }: ConfirmModelDialogProps) {
  return (
    // Escape or a click outside closes it the same way as "Keep different models": nothing changes.
    <Dialog open onOpenChange={(_e, data) => !data.open && onKeep()}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>{`Use ${model} for every AI step?`}</DialogTitle>
          <DialogContent>
            {`${joinTitles(steps)} will all use ${model}. The models you picked for single steps are replaced.`}
          </DialogContent>
          <DialogActions fluid>
            <Button appearance="secondary" onClick={onKeep}>
              Keep different models
            </Button>
            <Button appearance="primary" onClick={onConfirm}>
              {`Use ${model} everywhere`}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}
