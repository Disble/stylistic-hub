import { Button, useId } from '@fluentui/react-components'
import { useState } from 'react'
import { splitModel } from '../../../pipeline'
import { ModelCombobox } from '../../../ui/model-combobox'
import { modelName } from '../../../pipeline'
import type { OptionControlProps } from '../option-controls.types'
import {
  CHANGE,
  DONE,
  LABEL,
  NO_MODEL,
  PICK_LABEL,
  PICK_PLACEHOLDER,
  SIGN_IN,
  USE_SAME,
  useStyles
} from './model-control.constants'
import { fallbackLine, ownerLine } from './model-control.helpers'

/** The model of a step: the one it runs with, who it belongs to, and the way to pick another for this step only. */
export function ModelControl({ step, models, providers, sharedModel, onSave }: OptionControlProps<'model'>) {
  const styles = useStyles()
  const editId = useId('model-edit')
  const [picking, setPicking] = useState(false)
  const model = step.model
  const effective = model?.effective ?? null
  const shown = effective ? modelName(models, effective) : NO_MODEL
  const current = model?.chosen ?? effective
  return (
    <div className={styles.control}>
      <span className={styles.label}>{LABEL}</span>
      <div className={styles.current}>
        <span className={styles.who}>
          <span className={styles.line}>{shown}</span>
          {effective && <span className={styles.muted}>{ownerLine(effective, providers, sharedModel)}</span>}
        </span>
        {models.length > 0 && (
          <Button
            className={styles.change}
            aria-expanded={picking}
            aria-controls={editId}
            onClick={() => setPicking((open) => !open)}
          >
            {picking ? DONE : CHANGE}
          </Button>
        )}
      </div>
      {model?.fallback && <span className={styles.muted}>{fallbackLine(shown)}</span>}
      {models.length === 0 && <span className={styles.muted}>{SIGN_IN}</span>}
      {models.length > 0 && model?.chosen && (
        <Button className={styles.reset} appearance="subtle" size="small" onClick={() => onSave(null)}>
          {USE_SAME}
        </Button>
      )}
      {picking && (
        <div id={editId} className={styles.edit}>
          <ModelCombobox
            label={PICK_LABEL}
            placeholder={PICK_PLACEHOLDER}
            models={models}
            providers={providers}
            model={current ? splitModel(current) : undefined}
            onChoose={(provider, id) => onSave(`${provider}/${id}`)}
          />
          {step.modelHint && <span className={styles.muted}>{step.modelHint}</span>}
        </div>
      )}
    </div>
  )
}
