import { MessageBar, MessageBarBody, MessageBarTitle } from '@fluentui/react-components'
import { DownloadActions } from '../download-actions'
import { downloadNotice } from './download-section.helpers'
import type { DownloadSectionProps } from './download-section.types'

/** What a hub with nothing in Word shows: the download notice, its actions, and any download error. */
export function DownloadSection({
  downloaded,
  requested,
  offer,
  catalogKnown,
  download,
  downloadError,
  onInstall,
  onCheck
}: DownloadSectionProps) {
  return (
    <>
      <MessageBar intent="warning">
        <MessageBarBody>{downloadNotice(downloaded, offer, catalogKnown)}</MessageBarBody>
      </MessageBar>
      {!downloaded && (
        <DownloadActions
          requested={requested}
          offer={offer}
          download={download}
          onInstall={onInstall}
          onCheck={onCheck}
        />
      )}
      {downloadError && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>
            <MessageBarTitle>Stylistic for Word was not downloaded</MessageBarTitle>
            {downloadError}
          </MessageBarBody>
        </MessageBar>
      )}
    </>
  )
}
