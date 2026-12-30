import { Page } from '../../ui/layout'
import { ServerWaiting } from '../../ui/server-waiting'
import { AgentConnection } from '../agent-connection'
import { AgentPill } from '../agent-pill'
import { DeveloperSection } from '../developer-section'
import { ExaKeySection } from '../exa-key-section'
import { StartupSection } from '../startup-section'
import { useAgentConnection } from '../use-agent-connection'
import { useExaKey } from '../use-exa-key'
import { useStartAtLogin } from '../use-start-at-login'
import { DESCRIPTION, WAITING, useStyles } from './settings-screen.constants'
import type { SettingsScreenProps } from './settings-screen.types'

/** How the hub behaves on this computer: whether it starts with Windows, the optional Exa key, the Developer switches and, while datasets and experiments are on, the agent connection. */
export function SettingsScreen({ developer }: SettingsScreenProps) {
  const styles = useStyles()
  const agent = useAgentConnection(developer.switches.experiments)
  const startup = useStartAtLogin()
  const exaKey = useExaKey()
  if (developer.waiting && !developer.error) return <ServerWaiting label={WAITING} />
  return (
    <Page
      title="Settings"
      description={DESCRIPTION}
      actions={developer.switches.experiments && <AgentPill connection={agent} />}
    >
      <div className={styles.sections}>
        <StartupSection startup={startup} />
        <ExaKeySection exaKey={exaKey} />
        <DeveloperSection developer={developer} />
        {developer.switches.experiments && <AgentConnection connection={agent} />}
      </div>
    </Page>
  )
}
