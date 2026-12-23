import { Badge } from '@fluentui/react-components'
import { useStyles } from './canvas-card.constants'
import type { KindBodyProps } from './canvas-card.types'

/** What was kept and why, with a chip for each test it rests on, named by the test's place among the experiment's. */
export function ConclusionBody({ card, context }: KindBodyProps<'conclusion'>) {
  const styles = useStyles()
  const { headline, text, testIds } = card.data
  return (
    <>
      <div className={styles.strong}>{headline}</div>
      <p className={styles.text}>{text}</p>
      {testIds.length > 0 && (
        <div className={styles.chips}>
          {testIds.map((id) => (
            <Badge key={id} appearance="outline" color="brand" shape="rounded" size="large">
              Test {context.tests.findIndex((test) => test.id === id) + 1 || '?'}
            </Badge>
          ))}
        </div>
      )}
    </>
  )
}
