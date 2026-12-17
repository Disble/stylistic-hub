import { useServerStatus, wordModuleId } from '../../hub-state'
import { Page } from '../../ui/layout'
import { DownloadSection } from '../download-section'
import { SetupProgress } from '../setup-progress'
import { useWordConnection } from '../use-word-connection'
import { useWordDownload } from '../use-word-download'
import { useWordSwitch } from '../use-word-switch'
import { WordAlerts } from '../word-alerts'
import { WordSetup } from '../word-setup'
import { WordSwitch } from '../word-switch'
import { wordSteps } from '../word-steps'
import { useStyles } from './word-screen.constants'
import { downloadState } from './word-screen.helpers'

/** Adds Stylistic to Word for this Windows user, repairs it, or removes it. */
export function WordScreen() {
  const styles = useStyles()
  const { status, busy, error, run } = useWordConnection()
  const moduleId = wordModuleId(status)
  const { library, download, downloadError, install, checkNow } = useWordDownload(moduleId)
  const wordSwitch = useWordSwitch(status, library)
  const address = useServerStatus()?.address ?? 'https://localhost:41730'
  const { downloaded, requested, offer } = downloadState(library, moduleId)

  const steps = status?.available ? wordSteps(status, address, styles.mono) : []
  const current = steps.findIndex((step) => !step.done)

  return (
    <Page
      title="Stylistic for Word"
      description="Editorial suggestions as Track Changes in the documents you already have."
      actions={status?.available && <SetupProgress current={current} total={steps.length} />}
    >
      {status && !status.available && wordSwitch.shown && <WordSwitch {...wordSwitch} />}
      {status && !status.available && !wordSwitch.shown && (
        <DownloadSection
          downloaded={downloaded}
          requested={requested}
          offer={offer}
          catalogKnown={Boolean(library?.catalog)}
          download={download}
          downloadError={downloadError}
          onInstall={install}
          onCheck={checkNow}
        />
      )}

      <WordAlerts connecting={busy === 'connect'} error={error} />

      {status?.available && (
        <WordSetup
          status={status}
          steps={steps}
          current={current}
          address={address}
          busy={busy}
          onAction={run}
        />
      )}
    </Page>
  )
}
