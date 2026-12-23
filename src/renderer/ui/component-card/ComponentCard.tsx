import { Text } from '@fluentui/react-components'
import { Details, Surface } from '../layout'
import { useStyles } from './component-card.constants'
import type { ComponentCardProps } from './component-card.types'

/**
 * One component on this computer, the same on Home and in the Library: its icon and state, what it is, its facts,
 * anything it needs to say, and its actions at the foot of the card.
 */
export function ComponentCard({
  title,
  caption,
  icon,
  badge,
  details,
  children,
  action
}: ComponentCardProps) {
  const styles = useStyles()
  return (
    <Surface as="article" label={title} className={styles.card}>
      <div className={styles.cardTop}>
        {icon}
        {badge}
      </div>
      <div className={styles.identity}>
        <h3 className={styles.cardTitle}>{title}</h3>
        {caption && (
          <Text size={200} className={styles.caption}>
            {caption}
          </Text>
        )}
      </div>
      <Details items={details} />
      {children}
      {action && <div className={styles.cardActions}>{action}</div>}
    </Surface>
  )
}
