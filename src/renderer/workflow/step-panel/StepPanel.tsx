import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DataFlow } from '../data-flow'
import { OptionControl } from '../option-controls'
import { RUNNING_NOTE, useStyles } from './step-panel.constants'
import type { StepPanelProps } from './step-panel.types'

/** The side panel of the picked step; the controls come from the kinds of its options, never from its id. */
export function StepPanel({ step, models, providers, sharedModel, running, onSave }: StepPanelProps) {
  const styles = useStyles()
  return (
    <aside aria-label="Step details" className={styles.panel}>
      {running && <div className={styles.note}>{RUNNING_NOTE}</div>}
      <div className={styles.intro}>
        <h2 className={styles.title}>{step.title}</h2>
        <p className={styles.text}>{step.description}</p>
      </div>
      {!step.available && step.unavailableReason && (
        <MessageBar intent="warning" className={styles.unavailable}>
          <MessageBarBody>{step.unavailableReason}</MessageBarBody>
        </MessageBar>
      )}
      {step.options.map((option) => (
        <OptionControl
          key={option.id}
          option={option}
          step={step}
          models={models}
          providers={providers}
          sharedModel={sharedModel}
          onSave={(value) => onSave(option.id, value)}
        />
      ))}
      <DataFlow step={step} providers={providers} />
    </aside>
  )
}
