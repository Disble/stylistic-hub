import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import type { ServerStatus } from '../../../shared/bridge'
import { crashMessage } from './server-alerts.helpers'

/** Unexpected exits, and why the hub rolled back or stopped the server. */
export function ServerAlerts({ status }: { status: ServerStatus }) {
  return (
    <>
      {status.crashes > 0 && (
        <MessageBar intent={status.state === 'restarting' ? 'error' : 'warning'} role="alert">
          <MessageBarBody>{crashMessage(status)}</MessageBarBody>
        </MessageBar>
      )}
      {status.reason && (
        <MessageBar intent="warning">
          <MessageBarBody>{status.reason}</MessageBarBody>
        </MessageBar>
      )}
    </>
  )
}
