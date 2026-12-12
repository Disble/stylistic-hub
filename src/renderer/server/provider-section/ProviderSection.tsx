import { Badge, Button, Text } from '@fluentui/react-components'
import { useProviderState, type Screen } from '../../hub-state'
import { Section, Surface } from '../../ui/layout'
import { useStyles } from './provider-section.constants'

/** The AI provider the server calls, with the way to connect or change it. */
export function ProviderSection({ onOpen }: { onOpen: (screen: Screen) => void }) {
  const styles = useStyles()
  const provider = useProviderState()
  const connected = provider?.connected ?? []
  const chosen = connected.find((p) => p.id === provider?.model?.provider)
  return (
    <Section title="AI provider" caption="Managed by Pi · credentials stay on this computer">
      <Surface className={styles.provider}>
        {provider?.model && chosen ? (
          <>
            <span className={styles.providerText}>
              <Text weight="semibold">{chosen.name}</Text>
              <Text size={200} font="monospace">
                {provider.model.name}
              </Text>
            </span>
            <Badge appearance="tint" color="success">
              Connected
            </Badge>
            <Button onClick={() => onOpen('provider')}>Change provider</Button>
          </>
        ) : (
          <>
            <span className={styles.providerText}>
              <Text weight="semibold">{connected.length ? 'No model chosen' : 'No provider connected'}</Text>
              <Text size={200}>Corrections need a signed-in provider and a model.</Text>
            </span>
            <Button appearance="primary" onClick={() => onOpen('provider')}>
              Connect a provider
            </Button>
          </>
        )}
      </Surface>
    </Section>
  )
}
