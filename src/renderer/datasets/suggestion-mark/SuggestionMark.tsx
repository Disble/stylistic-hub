import { Badge } from '@fluentui/react-components'
import { DECISION_PILLS, useStyles } from './suggestion-mark.constants'
import type { SuggestionMarkProps } from './suggestion-mark.types'

/** The words a suggestion changes, struck out and followed by their replacement; a comment only marks its words. */
export function SuggestionMark({ suggestion, decisions }: SuggestionMarkProps) {
  const styles = useStyles()
  const pill = DECISION_PILLS[suggestion.decision ?? 'none']
  return (
    <>
      {suggestion.replacement === undefined ? (
        suggestion.anchor
      ) : (
        <>
          <del className={styles.removed}>{suggestion.anchor}</del>
          <ins className={styles.added}>{suggestion.replacement}</ins>
        </>
      )}
      {decisions && (
        <Badge className={styles.pill} appearance="tint" color={pill.color} shape="rounded" size="small">
          {pill.text}
        </Badge>
      )}
    </>
  )
}
