import { useState } from 'react'
import { modelsInUse } from '../../pipeline'
import { PipelineCanvas } from '../pipeline-canvas'
import { StepPanel } from '../step-panel'
import { useStyles } from './workflow-board.constants'
import { defaultStep } from './workflow-board.helpers'
import type { WorkflowBoardProps } from './workflow-board.types'

/** The canvas of a server that describes its pipeline, and the panel of the picked step: the first adjustable one until another is picked. */
export function WorkflowBoard({ view, models, providers, onSave }: WorkflowBoardProps) {
  const styles = useStyles()
  const [pickedId, setPickedId] = useState<string>()
  const picked = view.steps.find((step) => step.id === pickedId) ?? defaultStep(view.steps)
  return (
    <div className={styles.board}>
      <PipelineCanvas steps={view.steps} models={models} selectedId={picked?.id} onSelect={setPickedId} />
      {picked && (
        <StepPanel
          key={picked.id}
          step={picked}
          models={models}
          providers={providers}
          sharedModel={modelsInUse(view).length === 1}
          onSave={(option, value) => onSave(picked.id, option, value)}
        />
      )}
    </div>
  )
}
