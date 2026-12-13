import { Button, MessageBar, MessageBarBody, Spinner } from '@fluentui/react-components'
import { MarkdownEditor } from '../markdown-editor'
import { ANALYSIS_BANNER, EMPTY_NOTE, useStyles } from './editor-column.constants'
import type { EditorColumnProps } from './editor-column.types'

/** The column beside the index: failures, the analysis banner and the editor, which holds the empty-profile note. */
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
        <div role="status" className={styles.banner}>
          <svg aria-hidden viewBox="0 0 24 24" className={styles.bannerIcon}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5 M12 16v.5" />
          </svg>
          <span className={styles.bannerText}>{ANALYSIS_BANNER}</span>
          <Button appearance="primary" className={styles.keep} onClick={onKeepBoth}>
            Keep both
          </Button>
        </div>
      )}
      {ready ? (
        <MarkdownEditor {...editor} note={fresh ? EMPTY_NOTE : undefined} />
      ) : (
        !error && <Spinner label="Loading the profile…" />
      )}
    </div>
  )
}
