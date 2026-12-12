import {
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  mergeClasses,
  Spinner
} from '@fluentui/react-components'
import { MarkdownEditor } from '../markdown-editor'
import { ANALYSIS_BANNER, EMPTY_NOTE, useStyles } from './editor-column.constants'
import type { EditorColumnProps } from './editor-column.types'

/** The column beside the index: failures, the analysis banner, the empty-profile note and the editor. */
export function EditorColumn({ error, merging, onKeepBoth, fresh, ready, editor }: EditorColumnProps) {
  const styles = useStyles()
  return (
    <div className={styles.column}>
      {error && (
        <MessageBar intent="error" className={styles.narrow}>
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
      {merging && (
        <MessageBar intent="info" className={styles.narrow}>
          <MessageBarBody>{ANALYSIS_BANNER}</MessageBarBody>
          <MessageBarActions>
            <Button appearance="primary" onClick={onKeepBoth}>
              Keep both
            </Button>
          </MessageBarActions>
        </MessageBar>
      )}
      {fresh && <p className={mergeClasses(styles.note, styles.narrow)}>{EMPTY_NOTE}</p>}
      {ready ? <MarkdownEditor {...editor} /> : !error && <Spinner label="Loading the profile…" />}
    </div>
  )
}
