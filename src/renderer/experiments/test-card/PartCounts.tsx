import { FactList } from '../../datasets/fact-list'
import { countsOf, partsLine } from './test-card.helpers'
import { useStyles } from './test-card.constants'
import type { PartCountsProps } from './test-card.types'

/** The counts of one replayed part, with the part named above them when the test replayed more than one. */
export function PartCounts({ result, named }: PartCountsProps) {
  const styles = useStyles()
  return (
    <div className={styles.part}>
      {named && <span className={styles.partName}>{partsLine([result])}</span>}
      <FactList facts={countsOf(result)} gap={8} />
    </div>
  )
}
