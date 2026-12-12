import { Button, MessageBar, MessageBarBody, Spinner } from '@fluentui/react-components'
import { useStyles } from './hub-update.constants'
import type { HubUpdateProps } from './hub-update.types'

/** The hub's own update on its card: each step as it happens, the restart once it is ready, or why it failed. */
export function HubUpdate({ update, run }: HubUpdateProps) {
  const styles = useStyles()
  switch (update.state) {
    case 'up-to-date':
      return <p className={styles.status}>Up to date: no newer hub on this channel.</p>
    case 'downloading':
      return (
        <Spinner size="tiny" labelPosition="after" label={`Downloading and verifying ${update.version}…`} />
      )
    case 'ready':
      return (
        <div className={styles.ready}>
          <p className={styles.status}>{update.version} is downloaded and verified.</p>
          <Button appearance="primary" onClick={() => run(window.hub.library.restart)}>
            Restart and update to {update.version}
          </Button>
        </div>
      )
    case 'failed':
      return (
        <MessageBar intent="warning">
          <MessageBarBody>
            Could not update to {update.version} ({update.reason}). The next check tries again.
          </MessageBarBody>
        </MessageBar>
      )
  }
}
