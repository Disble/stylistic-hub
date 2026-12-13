import { MessageBar, MessageBarBody, Text } from '@fluentui/react-components'
import { DataFlow } from '../data-flow'
import { FastModeControl } from '../option-controls/fast-mode-control'
import { OptionControl } from '../option-controls'
import { Surface } from '../../ui/layout'
import { PICK_A_STEP, useStyles } from './step-panel.constants'
import type { StepPanelProps } from './step-panel.types'

/** The side panel of the picked step; the controls come from the kinds of its options, never from its id. */
export function StepPanel({ step, models, providers, sharedModel, onSave }: StepPanelProps) {
  const styles = useStyles()
  if (!step)
    return (
      <Surface as="aside" label="Step details" className={styles.panel}>
        <Text className={styles.text}>{PICK_A_STEP}</Text>
      </Surface>
    )
  return (
    <Surface as="aside" label="Step details" className={styles.panel}>
      <h2 className={styles.title}>{step.title}</h2>
      <Text as="p" className={styles.text}>
        {step.description}
      </Text>
      {!step.available && step.unavailableReason && (
        <MessageBar intent="warning">
          <MessageBarBody>{step.unavailableReason}</MessageBarBody>
        </MessageBar>
      )}
      <DataFlow step={step} providers={providers} />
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
      {step.usesModel && <FastModeControl model={step.model?.effective ?? undefined} />}
    </Surface>
  )
}
