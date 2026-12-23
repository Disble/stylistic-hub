import { Checkmark12Filled } from '@fluentui/react-icons'
import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './canvas-card.constants'
import type { KindBodyProps } from './canvas-card.types'

/** What the change must achieve, as a short list; a line the tests show met is ticked. */
export function RequirementsBody({ card }: KindBodyProps<'requirements'>) {
  const styles = useStyles()
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'contents' }}>
      {card.data.items.map(({ text, met }) => (
        <li key={text} className={styles.requirement}>
          <span
            role="img"
            aria-label={met ? 'Met' : 'Not met yet'}
            className={mergeClasses(styles.box, met && styles.boxMet)}
          >
            {met && <Checkmark12Filled />}
          </span>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}
