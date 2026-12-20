import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { Section, Surface } from '../../ui/layout'
import { SwitchRow } from '../../ui/switch-row'
import { CAPTION, SWITCHES, TITLE, useStyles } from './developer-section.constants'
import type { DeveloperSectionProps } from './developer-section.types'

/** The two developer switches, one row each, and the reason a save failed. */
export function DeveloperSection({ developer }: DeveloperSectionProps) {
  const styles = useStyles()
  return (
    <Section title={TITLE} caption={CAPTION}>
      <Surface className={styles.card}>
        {SWITCHES.map(({ name, title, description }) => (
          <SwitchRow
            key={name}
            title={title}
            description={description}
            checked={developer.switches[name]}
            disabled={developer.saving}
            onChange={(on) => void developer.toggle(name, on)}
          />
        ))}
      </Surface>
      {developer.error && (
        <MessageBar intent="error">
          <MessageBarBody>{developer.error}</MessageBarBody>
        </MessageBar>
      )}
    </Section>
  )
}
