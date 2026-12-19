import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './status-mark.constants'
import type { StatusMarkProps } from './status-mark.types'

/** Where something stands, as a colored mark and a word: the mark is round for what went well, square otherwise. */
export function StatusMark({ text, tone, round }: StatusMarkProps) {
  const styles = useStyles()
  return (
    <span className={styles.status}>
      <span aria-hidden="true" className={mergeClasses(styles.mark, round && styles.round, styles[tone])} />
      {text}
    </span>
  )
}
