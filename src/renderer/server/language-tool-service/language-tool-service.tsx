import { Button, ProgressBar } from '@fluentui/react-components'
import type { LanguageToolStatus } from '../../../shared/bridge'
import { Service } from '../service'
import { useStyles } from './language-tool-service.constants'
import { badge } from './language-tool-service.helpers'

/** The static checks' engine as a service card: what it is, how far its one-time download is, and a retry. */
export function LanguageToolService({ status }: { status: LanguageToolStatus | undefined }) {
  const styles = useStyles()
  const { label, color } = badge(status)
  return (
    <Service
      title="Spelling and grammar"
      state={label}
      color={color}
      lines={[
        'LanguageTool 6.6 with Java 21 · on this computer',
        'Checks spelling and grammar before the AI review. About 300 MB, downloaded once.'
      ]}
    >
      {status?.state === 'downloading' && (
        <ProgressBar value={status.receivedBytes} max={status.totalBytes} />
      )}
      {status?.state === 'failed' && (
        <div className={styles.failure}>
          <p className={styles.error}>Download failed: {status.reason}.</p>
          <Button className={styles.retry} onClick={() => void window.hub.languageTool.retry()}>
            Try again
          </Button>
        </div>
      )}
    </Service>
  )
}
