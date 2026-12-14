import { DESCRIPTION, useStyles } from './workflow-header.constants'
import type { WorkflowHeaderProps } from './workflow-header.types'

/** The band over the screen: its title and what it is for on the left, the settings of every AI step on the right. */
export function WorkflowHeader({ children }: WorkflowHeaderProps) {
  const styles = useStyles()
  return (
    <header className={styles.band}>
      <div className={styles.heading}>
        <h1 className={styles.title}>Workflow</h1>
        <p className={styles.description}>
          {DESCRIPTION.before}
          <b className={styles.mark}>{DESCRIPTION.mark}</b>
          {DESCRIPTION.after}
        </p>
      </div>
      {children && <div className={styles.settings}>{children}</div>}
    </header>
  )
}
