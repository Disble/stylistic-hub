import { mergeClasses } from '@fluentui/react-components'
import { SelectionAction } from '../selection-action'
import { useEditorSync } from '../use-editor-sync'
import { useEditorView } from '../use-editor-view'
import { useStyles } from './markdown-editor.constants'
import type { MarkdownEditorProps } from './markdown-editor.types'

/**
 * The profile's Markdown editor (CodeMirror 6): live view or source view, with a read-only preview for
 * a proposal or a merge that awaits an answer. It reports only edits the user makes, the line at its
 * top as the user scrolls, and offers the selected text to Pi.
 */
export function MarkdownEditor(props: MarkdownEditorProps) {
  const { value, mode, preview, placeholderLine, note, onQuote } = props
  const styles = useStyles()
  const { view, card, host, anchor, setAnchor } = useEditorView(props)
  useEditorSync({ view, value, preview, placeholderLine, mode })

  return (
    <div
      ref={card}
      className={mergeClasses(styles.card, mode === 'source' && styles.wide)}
      onBlur={(event) => {
        // Focus moving to something else, such as the composer, drops the offer; the action itself keeps it.
        if (event.relatedTarget && !card.current?.contains(event.relatedTarget as Node)) setAnchor(undefined)
      }}
    >
      <div className={mergeClasses(styles.frame, note !== undefined && styles.withNote)}>
        {note !== undefined && <p className={styles.note}>{note}</p>}
        <div ref={host} className={styles.host} />
      </div>
      {anchor && onQuote && (
        <SelectionAction
          x={anchor.x}
          y={anchor.y}
          onAsk={() => {
            onQuote(anchor.text)
            setAnchor(undefined)
          }}
        />
      )}
    </div>
  )
}
