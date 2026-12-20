import { useStyles } from './fact-list.constants'
import type { FactListProps, StrongProps } from './fact-list.types'

/** Names and their values in two columns, as the cards of the datasets screens list what they know. */
export function FactList({ facts, gap = 10 }: FactListProps) {
  const styles = useStyles()
  return (
    <dl className={styles.list} style={{ rowGap: gap }}>
      {facts.map(([name, value]) => (
        <div key={name} style={{ display: 'contents' }}>
          <dt className={styles.name}>{name}</dt>
          <dd className={styles.value}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A value of a fact that stands out: semibold, as the mockups set a model or a version. */
export function Strong({ children }: StrongProps) {
  const styles = useStyles()
  return <span className={styles.strong}>{children}</span>
}
