import { Combobox, Field, Option, OptionGroup } from '@fluentui/react-components'
import { useState } from 'react'
import { NO_MATCH, SUGGESTED_LABEL, SUGGESTED_PREFIX, useStyles } from './model-combobox.constants'
import { findModel, groupModels, modelKey, parseKey, suggestedModels } from './model-combobox.helpers'
import type { ModelComboboxProps } from './model-combobox.types'

/** Chooses a model among many: grouped by provider, filtered by what is typed, suggestions first. */
export function ModelCombobox({
  label,
  models,
  providers,
  model,
  placeholder,
  suggested = [],
  hint,
  disabled = false,
  onChoose
}: ModelComboboxProps) {
  const styles = useStyles()
  const [query, setQuery] = useState<string>()
  const chosen = findModel(models, model)
  const text = query ?? ''
  const groups = groupModels(models, providers, text)
  const suggestions = suggestedModels(models, providers, suggested, text)

  const select = (key: string | undefined) => {
    // Fluent clears the selection when the text is erased; keep the typed text so another name can be typed.
    if (!key) return
    setQuery(undefined)
    const { provider, id } = parseKey(
      key.startsWith(SUGGESTED_PREFIX) ? key.slice(SUGGESTED_PREFIX.length) : key
    )
    onChoose(provider, id)
  }

  return (
    <Field label={label} {...(hint ? { hint } : {})} className={styles.field}>
      <Combobox
        disabled={disabled}
        {...(placeholder ? { placeholder } : {})}
        value={query ?? chosen?.name ?? ''}
        selectedOptions={chosen ? [modelKey(chosen)] : []}
        onChange={(e) => setQuery(e.target.value)}
        onOpenChange={(_e, data) => {
          if (!data.open) setQuery(undefined)
        }}
        onOptionSelect={(_e, data) => select(data.optionValue)}
      >
        {suggestions.length > 0 && (
          <OptionGroup label={SUGGESTED_LABEL}>
            {suggestions.map((m) => (
              <Option key={modelKey(m)} value={SUGGESTED_PREFIX + modelKey(m)} text={m.name}>
                {m.name}
              </Option>
            ))}
          </OptionGroup>
        )}
        {groups.map((group) => (
          <OptionGroup key={group.key} label={group.label}>
            {group.models.map((m) => (
              <Option key={modelKey(m)} value={modelKey(m)} text={m.name}>
                {m.name}
              </Option>
            ))}
          </OptionGroup>
        ))}
        {groups.length === 0 && (
          <Option value="" text={NO_MATCH} disabled className={styles.empty}>
            {NO_MATCH}
          </Option>
        )}
      </Combobox>
    </Field>
  )
}
