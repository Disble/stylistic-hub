import { Field, Text, Textarea } from '@fluentui/react-components'
import { useState } from 'react'
import { countInstructions, instructionsLabel } from '../../instructions'
import type { OptionControlProps } from '../option-controls.types'
import { useStyles } from './text-control.constants'

/** A text the user writes, one instruction per line: saved when the field loses focus and the text changed. */
export function TextControl({ option, onSave }: OptionControlProps<'text'>) {
  const styles = useStyles()
  const [draft, setDraft] = useState(option.value)
  return (
    <div className={styles.control}>
      <Field label={{ children: option.label, weight: 'semibold' }}>
        <Textarea
          value={draft}
          maxLength={option.maxLength}
          resize="vertical"
          rows={4}
          {...(option.placeholder ? { placeholder: option.placeholder } : {})}
          onChange={(_event, data) => setDraft(data.value)}
          onBlur={() => draft !== option.value && onSave(draft)}
        />
      </Field>
      <Text size={200} className={styles.count}>
        {instructionsLabel(countInstructions(draft))}
      </Text>
    </div>
  )
}
