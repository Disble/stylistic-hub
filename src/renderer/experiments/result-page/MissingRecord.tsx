import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DatasetHeader } from '../../datasets/dataset-header'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { useStyles } from './result-page.constants'
import type { MissingRecordProps } from './result-page.types'

/** The screen of a test whose record cannot be read: the way back and the reason. */
export function MissingRecord({ experiment, nav, error }: MissingRecordProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: 'Experiments', onOpen: nav.list },
          { label: experiment.name, onOpen: () => nav.page(experiment.id) }
        ]}
        title="Test"
        description=""
      />
      <div className={styles.notices}>
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      </div>
    </div>
  )
}
