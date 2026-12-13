import { Text } from '@fluentui/react-components'
import { ModelCombobox } from '../../ui/model-combobox'
import { useStyles } from './model-picker.constants'
import type { ModelPickerProps } from './model-picker.types'

/** The model the corrections use, chosen among the signed-in providers' models, grouped by provider. */
export function ModelPicker({ models, model, providers, onChoose }: ModelPickerProps) {
  const styles = useStyles()
  if (models.length === 0)
    return <Text className={styles.muted}>Sign in to a provider to choose a model.</Text>
  return (
    <ModelCombobox
      label="Model for corrections"
      models={models}
      providers={providers}
      model={model}
      placeholder="Choose a model"
      onChoose={onChoose}
    />
  )
}
