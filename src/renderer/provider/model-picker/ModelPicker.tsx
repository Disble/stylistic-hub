import { Text } from '@fluentui/react-components'
import { ModelCombobox } from '../../ui/model-combobox'
import { useStyles } from './model-picker.constants'
import type { ModelPickerProps } from './model-picker.types'

/** The model every AI step uses, chosen among the signed-in providers' models, grouped by provider. */
export function ModelPicker({
  models,
  model,
  providers,
  placeholder = 'Choose a model',
  hint,
  onChoose
}: ModelPickerProps) {
  const styles = useStyles()
  if (models.length === 0)
    return <Text className={styles.muted}>Sign in to a provider to choose a model.</Text>
  return (
    <ModelCombobox
      label="Model for every AI step"
      models={models}
      providers={providers}
      model={model}
      placeholder={placeholder}
      hint={hint}
      onChoose={onChoose}
    />
  )
}
