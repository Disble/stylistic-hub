import { mergeClasses, useId } from '@fluentui/react-components'
import { useStyles } from './group-box.constants'
import type { GroupBoxProps } from './group-box.types'

/** A box with a label around the steps of one group; the label names the group for assistive technology. */
export function GroupBox({ variant, title, caption, children }: GroupBoxProps) {
  const styles = useStyles()
  const titleId = useId('group-title')
  return (
    <div role="group" aria-labelledby={titleId} className={mergeClasses(styles.box, styles[variant])}>
      <div className={mergeClasses(styles.heading, variant === 'request' && styles.stackedHeading)}>
        <span
          id={titleId}
          className={mergeClasses(styles.title, variant === 'analysis' && styles.analysisTitle)}
        >
          {title}
        </span>
        {caption && <span className={styles.caption}>{caption}</span>}
      </div>
      {children}
    </div>
  )
}
