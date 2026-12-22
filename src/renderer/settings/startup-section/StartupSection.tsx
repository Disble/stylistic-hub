import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { Section, Surface } from '../../ui/layout'
import { SwitchRow } from '../../ui/switch-row'
import { CAPTION, SWITCH_DESCRIPTION, SWITCH_TITLE, TITLE, useStyles } from './startup-section.constants'
import type { StartupSectionProps } from './startup-section.types'

/** Whether the hub starts with Windows, and the reason a save failed. */
export function StartupSection({ startup }: StartupSectionProps) {
  const styles = useStyles()
  return (
    <Section title={TITLE} caption={CAPTION}>
      <Surface className={styles.card}>
        <SwitchRow
          title={SWITCH_TITLE}
          description={SWITCH_DESCRIPTION}
          checked={startup.on}
          disabled={startup.saving}
          onChange={(on) => void startup.toggle(on)}
        />
      </Surface>
      {startup.error && (
        <MessageBar intent="error">
          <MessageBarBody>{startup.error}</MessageBarBody>
        </MessageBar>
      )}
    </Section>
  )
}
