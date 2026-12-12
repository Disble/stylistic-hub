import { Button, MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components'
import type { DownloadActionsProps } from './download-actions.types'

/** The install / pending / check controls for a hub with nothing downloaded yet. */
export function DownloadActions({ requested, offer, download, onInstall, onCheck }: DownloadActionsProps) {
  if (requested)
    return (
      <>
        <MessageBar intent="info" role="status">
          <MessageBarBody>
            <MessageBarTitle>Install requested</MessageBarTitle>
            The hub downloads Stylistic for Word at the next catalog check.
          </MessageBarBody>
        </MessageBar>
        <span>
          <Button disabled={download !== undefined} onClick={onCheck}>
            {download === 'check' ? 'Checking…' : 'Check now'}
          </Button>
        </span>
      </>
    )
  if (!offer) return null
  return (
    <span>
      <Button appearance="primary" disabled={download !== undefined} onClick={onInstall}>
        {download === 'install' ? 'Installing…' : 'Install Stylistic for Word'}
      </Button>
    </span>
  )
}
