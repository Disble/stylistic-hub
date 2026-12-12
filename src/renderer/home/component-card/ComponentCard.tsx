import { mergeClasses, Text } from '@fluentui/react-components'
import { Details, Surface } from '../../ui/layout'
import { useStyles } from './component-card.constants'
import type { ComponentCardProps } from './component-card.types'

/** One component on this computer: its state, what it is, its facts and the screen that manages it. */
export function ComponentCard({
  title,
  caption,
  icon: Icon,
  iconClass,
  badge,
  details,
  action
}: ComponentCardProps) {
  const styles = useStyles()
  return (
    <Surface as="article" label={title}>
      <div className={styles.cardTop}>
        <span className={mergeClasses(styles.cardIcon, iconClass)}>
          <Icon aria-hidden />
        </span>
        {badge}
      </div>
      <div>
        <h3 className={styles.cardTitle}>{title}</h3>
        <Text size={200} className={styles.caption}>
          {caption}
        </Text>
      </div>
      <Details items={details} />
      <div className={styles.cardActions}>{action}</div>
    </Surface>
  )
}
