import { Desktop24Regular } from '@fluentui/react-icons'
import { EMPTY_TEXT, EMPTY_TITLE, useStyles } from './canvas-screen.constants'

/** What an empty canvas says: the agent's cards are what fills it. */
export function EmptyCanvas() {
  const styles = useStyles()
  return (
    <div className={styles.empty}>
      <Desktop24Regular aria-hidden="true" className={styles.emptyIcon} fontSize={32} />
      <div className={styles.emptyTitle}>{EMPTY_TITLE}</div>
      <div className={styles.emptyText}>{EMPTY_TEXT}</div>
    </div>
  )
}
