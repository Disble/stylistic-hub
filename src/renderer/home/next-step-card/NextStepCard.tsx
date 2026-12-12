import { Button, mergeClasses } from '@fluentui/react-components'
import { CheckmarkCircle20Filled } from '@fluentui/react-icons'
import type { Screen } from '../../hub-state'
import { Surface } from '../../ui/layout'
import { useStyles } from './next-step-card.constants'
import type { NextStep } from './next-step-card.types'

/** The next setup step as a call to action, or that Stylistic is ready once none is left. */
export function NextStepCard({
  next,
  onOpen
}: {
  next: NextStep | undefined
  onOpen: (screen: Screen) => void
}) {
  const styles = useStyles()
  return (
    <section aria-label="Next step">
      <Surface className={styles.next}>
        <span className={mergeClasses(styles.nextIcon, !next && styles.readyIcon)}>
          {next ? <next.icon aria-hidden /> : <CheckmarkCircle20Filled aria-hidden />}
        </span>
        <span className={styles.nextText}>
          <h3 className={styles.nextTitle}>{next?.title ?? 'Stylistic is ready in Word'}</h3>
          <p className={styles.muted}>
            {next?.body ??
              'Open any document and find Stylistic on the Home tab. The hub stays in the tray and starts with Windows to keep it there.'}
          </p>
        </span>
        {next && (
          <Button appearance="primary" onClick={() => onOpen(next.screen)}>
            {next.action}
          </Button>
        )}
      </Surface>
    </section>
  )
}
