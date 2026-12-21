import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './status-dot.constants'
import type { StatusDotProps } from './status-dot.types'

/** A green dot while something is on, a grey ring while it is not; decoration, the words beside it say the rest. */
export function StatusDot({ on }: StatusDotProps) {
  const styles = useStyles()
  return <span aria-hidden="true" className={mergeClasses(styles.dot, on ? styles.on : styles.off)} />
}
