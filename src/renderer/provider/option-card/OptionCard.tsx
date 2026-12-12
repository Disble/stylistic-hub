import { Surface } from '../../ui/layout'
import { useStyles } from './option-card.constants'
import type { OptionCardProps } from './option-card.types'

/** A connection option on the canvas: an icon, a title, a line on what it does, and its controls. */
export function OptionCard({ title, icon: Icon, body, children }: OptionCardProps) {
  const styles = useStyles()
  return (
    <Surface as="article" label={title}>
      <div className={styles.head}>
        <span className={styles.icon}>
          <Icon aria-hidden />
        </span>
        <h2 className={styles.title}>{title}</h2>
      </div>
      <p className={styles.muted}>{body}</p>
      {children}
    </Surface>
  )
}
