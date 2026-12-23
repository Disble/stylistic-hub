import { Badge } from '@fluentui/react-components'
import { Quote } from '../../datasets/marked-text'
import { NOT_FINISHED, NO_PART, useStyles } from './canvas-card.constants'
import { addedLine } from './canvas-card.helpers'
import type { KindBodyProps, TestBodyProps } from './canvas-card.types'

/**
 * What changed in one replayed part, in the counts of its comparison: the accepted suggestions lost, the rejected
 * ones back, and the new ones, which are listed as the words they replace and their replacement.
 */
export function TextBeforeNowBody({
  test,
  data
}: TestBodyProps & { data: KindBodyProps<'text_before_now'>['card']['data'] }) {
  const styles = useStyles()
  if (test.state !== 'done' || !test.result) return <p className={styles.quiet}>{NOT_FINISHED}</p>
  const part = test.result.parts.find(
    ({ chunkId, part: index }) => chunkId === data.chunkId && index === data.part
  )
  if (!part) return <p className={styles.quiet}>{NO_PART}</p>
  const { comparison } = part
  const added = comparison.added.map(addedLine).filter((line) => line !== undefined)
  return (
    <>
      <div className={styles.chips}>
        <Badge appearance="outline" color="brand" shape="rounded" size="large">
          Lost {comparison.acceptedLost}
        </Badge>
        <Badge appearance="outline" color="brand" shape="rounded" size="large">
          Back {comparison.rejectedBack}
        </Badge>
        <Badge appearance="outline" color="brand" shape="rounded" size="large">
          New {comparison.added.length}
        </Badge>
      </div>
      {added.map(([anchor, replacement]) => (
        <div key={`${anchor}|${replacement}`} className={styles.added}>
          <Quote>{anchor}</Quote>
          <span aria-hidden="true">→</span>
          <Quote strong>{replacement}</Quote>
        </div>
      ))}
    </>
  )
}
