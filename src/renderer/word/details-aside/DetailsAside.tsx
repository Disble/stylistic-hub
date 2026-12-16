import { Button, Divider } from '@fluentui/react-components'
import { Delete20Regular, Wrench20Regular } from '@fluentui/react-icons'
import { DEFAULT_WORKS_WITH } from '../../hub-state'
import { Details, Surface } from '../../ui/layout'
import { useStyles } from './details-aside.constants'
import type { DetailsAsideProps } from './details-aside.types'

/** The add-in facts with repair and remove once Stylistic is registered. */
export function DetailsAside({ status, address, busy, onAction }: DetailsAsideProps) {
  const styles = useStyles()
  return (
    <Surface as="aside" label="Details">
      <h2 className={styles.asideTitle}>Details</h2>
      <Details
        items={[
          { term: 'Version', value: status.version ?? '—', mono: true },
          { term: 'Works with', value: status.worksWith ?? DEFAULT_WORKS_WITH },
          ...(status.buildRange ? [{ term: 'Word build', value: status.buildRange, mono: true }] : []),
          { term: 'Talks to', value: `${address}/api`, mono: true },
          { term: 'Documents', value: 'Spanish' }
        ]}
      />
      {status.addinRegistered && (
        <>
          <Divider />
          <div className={styles.asideActions}>
            <Button
              icon={<Wrench20Regular />}
              disabled={busy !== undefined}
              onClick={() => onAction('connect')}
            >
              Repair installation
            </Button>
            <Button
              icon={<Delete20Regular />}
              disabled={busy !== undefined}
              onClick={() => onAction('disconnect')}
            >
              Remove from Word
            </Button>
          </div>
        </>
      )}
    </Surface>
  )
}
