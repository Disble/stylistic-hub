import { Button, Field, Select, Text } from '@fluentui/react-components'
import { Key20Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { OptionCard } from '../option-card'
import { ProviderRow, ProviderRows } from '../provider-row'
import { useStyles } from './api-key-card.constants'
import type { ApiKeyCardProps } from './api-key-card.types'

/** The providers that take an API key, picked from a list, and below it the saved keys, one row each. */
export function ApiKeyCard({ providers, onSignIn, onSignOut }: ApiKeyCardProps) {
  const styles = useStyles()
  const [chosenId, setChosenId] = useState('')
  const chosen = providers.find((p) => p.id === chosenId)
  const saved = providers.filter((p) => p.credential === 'api_key')
  return (
    <OptionCard
      title="Use an API key"
      icon={Key20Regular}
      body="Pay per use with a key from your provider’s console. Pi asks for the key and stores it on this computer."
    >
      <Field label="Provider">
        <Select value={chosenId} onChange={(_e, data) => setChosenId(data.value)}>
          <option value="">Choose a provider</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </Field>
      {saved.length ? (
        <ProviderRows>
          {saved.map((p) => (
            <ProviderRow
              key={p.id}
              provider={p}
              connected
              connectedLabel="Key saved"
              onSignIn={onSignIn}
              onSignOut={onSignOut}
            />
          ))}
        </ProviderRows>
      ) : (
        <Text className={styles.muted}>No API keys saved.</Text>
      )}
      <div className={styles.actions}>
        <Button appearance="primary" disabled={!chosen} onClick={() => chosen && onSignIn(chosen)}>
          Sign in with an API key
        </Button>
      </div>
    </OptionCard>
  )
}
