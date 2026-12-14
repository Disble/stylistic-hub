import { Badge } from '@fluentui/react-components'
import { Surface } from '../../ui/layout'
import { useStyles } from './service.constants'
import type { ServiceProps } from './service.types'

/** One service the local server provides, with its state. */
export function Service({ title, state, color, lines, children }: ServiceProps) {
  const styles = useStyles()
  return (
    <Surface as="article" label={title}>
      <div className={styles.serviceTop}>
        <h3 className={styles.serviceTitle}>{title}</h3>
        <Badge appearance="tint" color={color}>
          {state}
        </Badge>
      </div>
      <div>
        <p className={styles.mono}>{lines[0]}</p>
        <p className={styles.muted}>{lines[1]}</p>
      </div>
      {children && <div className={styles.extra}>{children}</div>}
    </Surface>
  )
}
