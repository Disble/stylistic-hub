import { Button, Field, Select } from '@fluentui/react-components'
import { Key20Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { OptionCard } from '../option-card'
import { useStyles } from './api-key-card.constants'
import type { ApiKeyCardProps } from './api-key-card.types'

/** Providers with an API-key sign-in, picked from a list. */
export function ApiKeyCard({ providers, onSignIn, onSignOut }: ApiKeyCardProps) {
  const styles = useStyles()
  const [chosenId, setChosenId] = useState('')
  const chosen = providers.find((p) => p.id === chosenId)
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
              {p.authError ? `${p.name} (sign-in expired)` : p.configured ? `${p.name} (connected)` : p.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className={styles.actions}>
        <Button appearance="primary" disabled={!chosen} onClick={() => chosen && onSignIn(chosen)}>
          Sign in with an API key
        </Button>
        {chosen?.configured && <Button onClick={() => onSignOut(chosen)}>Sign out of {chosen.name}</Button>}
      </div>
    </OptionCard>
  )
}
