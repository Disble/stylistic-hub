import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './dataset-card.constants'
import type { CardHeadingProps, DatasetCardProps } from './dataset-card.types'

/** The title of a card with a line in small type under it. */
export function CardHeading({ title, subtitle }: CardHeadingProps) {
  const styles = useStyles()
  return (
    <div>
      <h2 className={styles.title}>{title}</h2>
      {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
    </div>
  )
}

/** A card of the datasets screens: its title and what is under it, then its content. */
export function DatasetCard({ label, title, subtitle, note, className, children }: DatasetCardProps) {
  const styles = useStyles()
  return (
    <section aria-label={label} className={mergeClasses(styles.card, className)}>
      <div className={styles.top}>
        <CardHeading title={title} subtitle={subtitle} />
        {note && <code className={styles.note}>{note}</code>}
      </div>
      {children}
    </section>
  )
}
