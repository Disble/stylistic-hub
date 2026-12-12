import { Button, Field, Input, Radio, RadioGroup } from '@fluentui/react-components'
import { useState, type FormEvent } from 'react'
import type { PromptFormProps } from './prompt-form.types'

/** The question the flow is waiting on, answered with Continue. */
export function PromptForm({ promptId, prompt, onAnswer }: PromptFormProps) {
  const [value, setValue] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onAnswer(promptId, value)
  }
  return (
    <form onSubmit={submit}>
      {prompt.type === 'select' ? (
        <Field label={prompt.message}>
          <RadioGroup value={value} onChange={(_e, data) => setValue(data.value)}>
            {prompt.options.map((option) => (
              <Radio key={option.id} value={option.id} label={option.label} />
            ))}
          </RadioGroup>
        </Field>
      ) : (
        <Field label={prompt.message}>
          <Input
            type={prompt.type === 'secret' ? 'password' : 'text'}
            value={value}
            onChange={(_e, data) => setValue(data.value)}
            {...(prompt.placeholder === undefined ? {} : { placeholder: prompt.placeholder })}
          />
        </Field>
      )}
      <Button type="submit" appearance="primary" style={{ marginTop: 12 }}>
        Continue
      </Button>
    </form>
  )
}
