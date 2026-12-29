import { Badge, Button, Field, Input, MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { useState, type FormEvent } from 'react'
import { Section, Surface } from '../../ui/layout'
import { BUTTONS, CAPTION, FIELD_LABEL, STATUS, TITLE, useStyles } from './exa-key-section.constants'
import type { ExaKeySectionProps } from './exa-key-section.types'

/** The author's optional Exa key for web searches: save one, replace it or remove it, and why a change failed. */
export function ExaKeySection({ exaKey }: ExaKeySectionProps) {
  const styles = useStyles()
  const [key, setKey] = useState('')
  const editing = !exaKey.saved || exaKey.replacing

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (exaKey.saving) return
    if (await exaKey.save(key)) setKey('')
  }

  const cancel = () => {
    setKey('')
    exaKey.cancelReplace()
  }

  const remove = () => {
    setKey('')
    void exaKey.remove()
  }

  return (
    <Section title={TITLE} caption={CAPTION}>
      <Surface className={styles.card}>
        {exaKey.saved ? (
          <div className={styles.row}>
            <Badge appearance="tint" color="success">
              {STATUS.saved}
            </Badge>
            {!exaKey.replacing && (
              <div className={styles.actions}>
                <Button size="small" disabled={exaKey.removing} onClick={exaKey.beginReplace}>
                  {BUTTONS.replace}
                </Button>
                <Button size="small" appearance="subtle" disabled={exaKey.removing} onClick={remove}>
                  {exaKey.removing ? STATUS.removing : BUTTONS.remove}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <Text className={styles.muted}>{STATUS.none}</Text>
        )}
        {editing && (
          <form className={styles.form} onSubmit={(event) => void submit(event)}>
            <Field label={FIELD_LABEL} className={styles.field}>
              <Input
                type="password"
                value={key}
                disabled={exaKey.saving}
                onChange={(_event, data) => setKey(data.value)}
              />
            </Field>
            <div className={styles.actions}>
              <Button type="submit" appearance="primary" disabled={exaKey.saving}>
                {exaKey.saving ? STATUS.saving : BUTTONS.save}
              </Button>
              {exaKey.saved && (
                <Button type="button" disabled={exaKey.saving} onClick={cancel}>
                  {BUTTONS.cancel}
                </Button>
              )}
            </div>
          </form>
        )}
      </Surface>
      {exaKey.error && (
        <MessageBar intent="error">
          <MessageBarBody>{exaKey.error}</MessageBarBody>
        </MessageBar>
      )}
    </Section>
  )
}
