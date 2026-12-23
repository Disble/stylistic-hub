import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle
} from '@fluentui/react-components'
import { TextBlock } from '../../metrics/analysis-view'
import { useStyles } from './planned-tests.constants'
import { wholeTitle } from './planned-tests.helpers'
import type { WholePromptProps } from './planned-tests.types'

/** The whole recorded text a change is in, exactly as the record keeps it, over the page until the author closes it. */
export function WholePrompt({ group, change, text, open, onClose }: WholePromptProps) {
  const styles = useStyles()
  return (
    <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
      <DialogSurface className={styles.dialog}>
        <DialogBody>
          <DialogTitle>{wholeTitle(group)}</DialogTitle>
          <DialogContent>
            <TextBlock
              title={`Change ${change.number}`}
              size={`${change.total} lines`}
              text={text}
              estimated={false}
              className={styles.wholeText}
            />
          </DialogContent>
          <DialogActions>
            <Button appearance="primary" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  )
}
