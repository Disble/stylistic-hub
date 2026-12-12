import { Field, Select, Text } from '@fluentui/react-components'
import { useStyles } from './model-picker.constants'
import { modelValue } from './model-picker.helpers'
import type { ModelPickerProps } from './model-picker.types'

/** The model the corrections use, chosen among the signed-in providers' models, grouped by provider. */
export function ModelPicker({ models, model, providers, onChoose }: ModelPickerProps) {
  const styles = useStyles()
  if (models.length === 0)
    return <Text className={styles.muted}>Sign in to a provider to choose a model.</Text>

  const choose = (value: string) => {
    const slash = value.indexOf('/')
    onChoose(value.slice(0, slash), value.slice(slash + 1))
  }
  const groups = [...new Set(models.map((m) => m.provider))]
  const nameOf = (id: string) => providers.find((p) => p.id === id)?.name ?? id
  return (
    <Field label="Model for corrections" className={styles.model}>
      <Select value={model ? modelValue(model) : ''} onChange={(_e, data) => choose(data.value)}>
        {!model && <option value="">Choose a model</option>}
        {groups.map((provider) => (
          <optgroup key={provider} label={nameOf(provider)}>
            {models
              .filter((m) => m.provider === provider)
              .map((m) => (
                <option key={modelValue(m)} value={modelValue(m)}>
                  {m.name}
                </option>
              ))}
          </optgroup>
        ))}
      </Select>
    </Field>
  )
}
