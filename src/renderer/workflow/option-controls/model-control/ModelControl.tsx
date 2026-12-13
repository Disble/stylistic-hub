import { Button, Text } from '@fluentui/react-components'
import { useState } from 'react'
import { splitModel } from '../../../pipeline'
import { ModelCombobox } from '../../../ui/model-combobox'
import { modelName } from '../../../pipeline'
import type { OptionControlProps } from '../option-controls.types'
import { CHANGE, DONE, NO_MODEL, SIGN_IN, USE_SAME, useStyles } from './model-control.constants'
import { fallbackLine, ownerLine } from './model-control.helpers'

/** The model of a step: the one it runs with, who it belongs to, and the way to pick another for this step only. */
export function ModelControl({ step, models, providers, sharedModel, onSave }: OptionControlProps<'model'>) {
  const styles = useStyles()
  const [picking, setPicking] = useState(false)
  const model = step.model
  const effective = model?.effective ?? null
  const shown = effective ? modelName(models, effective) : NO_MODEL
  const current = model?.chosen ?? effective
  return (
    <div className={styles.control}>
      <Text weight="semibold">{shown}</Text>
      {effective && <Text className={styles.muted}>{ownerLine(effective, providers, sharedModel)}</Text>}
      {model?.fallback && <Text className={styles.muted}>{fallbackLine(shown)}</Text>}
      {models.length === 0 ? (
        <Text className={styles.muted}>{SIGN_IN}</Text>
      ) : (
        <div className={styles.actions}>
          <Button size="small" onClick={() => setPicking((open) => !open)}>
            {picking ? DONE : CHANGE}
          </Button>
          {model?.chosen && (
            <Button size="small" appearance="subtle" onClick={() => onSave(null)}>
              {USE_SAME}
            </Button>
          )}
        </div>
      )}
      {picking && (
        <ModelCombobox
          label="Model for this step"
          models={models}
          providers={providers}
          model={current ? splitModel(current) : undefined}
          hint={step.modelHint}
          onChoose={(provider, id) => onSave(`${provider}/${id}`)}
        />
      )}
    </div>
  )
}
