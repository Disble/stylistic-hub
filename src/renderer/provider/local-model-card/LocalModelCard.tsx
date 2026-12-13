import {
  Badge,
  Button,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text
} from '@fluentui/react-components'
import { Desktop20Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { errorMessage } from '../../hub-state'
import { OptionCard } from '../option-card'
import { useStyles } from './local-model-card.constants'
import type { LocalModelCardProps } from './local-model-card.types'

/** A model server on this computer (Ollama, LM Studio…), added to Pi through `models.json`. */
export function LocalModelCard({ local, onConnect, onDisconnect }: LocalModelCardProps) {
  const styles = useStyles()
  const [address, setAddress] = useState('http://localhost:11434/v1')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | undefined>()

  const run = (action: () => Promise<void>) => {
    setBusy(true)
    setError(undefined)
    action()
      .catch((reason: unknown) => setError(errorMessage(reason)))
      .finally(() => setBusy(false))
  }

  const count = local && (local.models.length === 1 ? '1 model' : `${local.models.length} models`)
  return (
    <OptionCard
      title="Local model"
      icon={Desktop20Regular}
      body="Ollama, LM Studio or any OpenAI-compatible server on this computer. The model must support tool calls."
    >
      {local ? (
        <>
          <div className={styles.head}>
            <Text size={200} font="monospace" className={styles.rowName}>
              {`${local.baseUrl} · ${count}`}
            </Text>
            <Badge appearance="tint" color="success">
              Connected
            </Badge>
          </div>
          <Text size={200} className={styles.muted}>
            Its models are listed under Model for every AI step.
          </Text>
          <div className={styles.actions}>
            <Button disabled={busy} onClick={() => run(onDisconnect)}>
              Disconnect
            </Button>
          </div>
        </>
      ) : (
        <>
          <Field label="Server address">
            <Input type="url" value={address} onChange={(_e, data) => setAddress(data.value)} />
          </Field>
          <div className={styles.actions}>
            <Button
              appearance="primary"
              disabled={busy}
              {...(busy && { icon: <Spinner size="tiny" /> })}
              onClick={() => run(() => onConnect(address))}
            >
              Connect
            </Button>
          </div>
        </>
      )}
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
    </OptionCard>
  )
}
