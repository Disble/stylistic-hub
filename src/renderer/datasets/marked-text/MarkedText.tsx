import { mergeClasses } from '@fluentui/react-components'
import { SuggestionMark } from '../suggestion-mark'
import { useStyles } from './marked-text.constants'
import type { MarkedTextProps, QuoteProps } from './marked-text.types'

/**
 * One paragraph of a part's text with its suggestions marked in place, each followed by what the author decided
 * when `decisions` is on. With `onSelect` a suggestion is a button, and the selected one has the outline.
 */
export function MarkedText({ paragraph, selectedId, onSelect, decisions }: MarkedTextProps) {
  const styles = useStyles()
  return (
    <div className={styles.paragraph}>
      {paragraph.map((segment, index) => {
        if (segment.kind === 'text') return segment.text
        const { suggestion } = segment
        const selected = suggestion.id === selectedId
        const mark = <SuggestionMark suggestion={suggestion} decisions={decisions} />
        return onSelect ? (
          <button
            key={suggestion.id}
            type="button"
            aria-pressed={selected}
            className={mergeClasses(styles.pick, selected && styles.selected)}
            onClick={() => onSelect(suggestion.id)}
          >
            {mark}
          </button>
        ) : (
          <span key={index} className={mergeClasses(selected && styles.selected)}>
            {mark}
          </span>
        )
      })}
    </div>
  )
}

/** A piece of the author's text in a card: the original or the replacement of a suggestion. */
export function Quote({ children, strong }: QuoteProps) {
  const styles = useStyles()
  return <span className={mergeClasses(styles.quote, strong && styles.quoteStrong)}>{children}</span>
}
