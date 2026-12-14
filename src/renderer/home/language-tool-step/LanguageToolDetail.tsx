import { Button, ProgressBar } from '@fluentui/react-components'
import type { LanguageToolStatus } from '../../../shared/bridge'
import { megabytes } from '../../profiles/voice-strip/voice-strip.helpers'
import { useStyles } from './language-tool-step.constants'

/** What follows the step's label while LanguageTool downloads or when its download failed. */
export function LanguageToolDetail({ status }: { status: LanguageToolStatus }) {
  const styles = useStyles()
  if (status.state === 'downloading')
    return (
      <>
        <span className={styles.progress}>
          Downloading · {megabytes(status.receivedBytes)} of {megabytes(status.totalBytes)} MB
        </span>
        <ProgressBar className={styles.bar} value={status.receivedBytes} max={status.totalBytes} />
      </>
    )
  if (status.state === 'failed')
    return (
      <>
        <span className={styles.error}>Download failed: {status.reason}.</span>
        <Button size="small" onClick={() => void window.hub.languageTool.retry()}>
          Try again
        </Button>
      </>
    )
  return null
}
