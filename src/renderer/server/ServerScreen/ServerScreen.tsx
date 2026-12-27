import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { ArrowClockwise20Regular, ArrowDownload20Regular, FolderOpen20Regular } from '@fluentui/react-icons'
import { useCallback, useState } from 'react'
import { errorMessage, useLanguageToolStatus, useServerStatus, type Screen } from '../../hub-state'
import { Details, Page, Section, Surface } from '../../ui/layout'
import { LanguageToolService } from '../language-tool-service'
import { ProviderSection } from '../provider-section'
import { ServerAlerts } from '../server-alerts'
import { SERVER_STATE } from '../server-state'
import { Service } from '../service'
import { UpdateChannels } from '../update-channels'
import { useStyles } from './server-screen.constants'

/** The local server: its services, the AI provider it calls, and what to do when something is wrong. */
export function ServerScreen({ onOpen }: { onOpen: (screen: Screen) => void }) {
  const styles = useStyles()
  const status = useServerStatus()
  const languageTool = useLanguageToolStatus()
  const [error, setError] = useState<string | undefined>()
  /** Where the last diagnostics bundle was saved. */
  const [saved, setSaved] = useState<string | undefined>()
  const { electron, node } = window.hub.versions

  /** Runs one action, showing why it failed. */
  const run = useCallback((action: () => Promise<void>) => {
    setError(undefined)
    action().catch((reason: unknown) => setError(errorMessage(reason)))
  }, [])

  if (!status) return null
  const { label, color } = SERVER_STATE[status.state]

  return (
    <Page
      title="Local server"
      description="Runs the analysis engine for Word on this computer. It starts with the hub, and the hub starts with Windows."
      meta={`Version ${status.version}`}
      actions={
        <>
          <Button icon={<FolderOpen20Regular />} onClick={() => run(window.hub.server.openLogs)}>
            Open logs folder
          </Button>
          <Button
            icon={<ArrowDownload20Regular />}
            onClick={() =>
              run(async () => {
                setSaved(undefined)
                setSaved(await window.hub.server.exportDiagnostics())
              })
            }
          >
            Export diagnostics
          </Button>
          <Button
            icon={<ArrowClockwise20Regular />}
            disabled={status.state === 'starting' || status.restartRefused === true}
            onClick={() => run(window.hub.server.restart)}
          >
            Restart
          </Button>
        </>
      }
    >
      <ServerAlerts status={status} />
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
      {saved && (
        <MessageBar intent="success">
          <MessageBarBody>
            Diagnostics saved to {saved}. It includes the logs, which may hold excerpts of analyzed text;
            check it before attaching it to a report.
          </MessageBarBody>
        </MessageBar>
      )}

      <Section title="Services">
        <div className={styles.services}>
          <Service
            title="Analysis API"
            state={label}
            color={color}
            lines={[`${status.address}/api`, 'Corrections and feedback for the Word add-in']}
          />
          <Service
            title="Database"
            state={status.state === 'restarting' ? 'Unavailable' : 'Ready'}
            color={status.state === 'restarting' ? 'danger' : 'success'}
            lines={[
              'stylistic.db',
              'Each document’s style profile and your correction preferences, in the app folder'
            ]}
          />
          <Service
            title="Word access"
            state="Secured"
            color="success"
            lines={['Hub token · this computer only', 'No accounts: one hub per Windows user']}
          />
          <LanguageToolService status={languageTool} />
        </div>
      </Section>

      <div className={styles.columns}>
        <ProviderSection onOpen={onOpen} />

        <Section title="This computer">
          <Surface>
            <Details
              items={[
                { term: 'Runtime', value: `Electron ${electron} · Node ${node}`, mono: true },
                {
                  term: 'Logs',
                  value: 'server.log, word-session.log and addin-apply-failures.log, in the logs folder'
                }
              ]}
            />
          </Surface>
        </Section>

        <UpdateChannels run={run} />
      </div>
    </Page>
  )
}
