import { useState } from 'react'
import { modelsInUse } from '../../pipeline'
import { liveState } from '../live-state'
import { PipelineCanvas } from '../pipeline-canvas'
import { StepPanel } from '../step-panel'
import { useStyles } from './workflow-board.constants'
import { defaultStep } from './workflow-board.helpers'
import type { WorkflowBoardProps } from './workflow-board.types'

/** The canvas of a server that describes its pipeline, and the panel of the picked step: the first adjustable one until another is picked. */
export function WorkflowBoard({ view, analysis, models, providers, onSave }: WorkflowBoardProps) {
  const styles = useStyles()
  const [pickedId, setPickedId] = useState<string>()
  const picked = view.steps.find((step) => step.id === pickedId) ?? defaultStep(view.steps)
  const live = analysis && liveState(view.steps, analysis)
  return (
    <div className={styles.board}>
      <PipelineCanvas
        steps={view.steps}
        models={models}
        selectedId={picked?.id}
        onSelect={setPickedId}
        live={live}
      />
      {picked && (
        <StepPanel
          key={picked.id}
          step={picked}
          models={models}
          providers={providers}
          sharedModel={modelsInUse(view).length === 1}
          running={live !== undefined}
          onSave={(option, value) => onSave(picked.id, option, value)}
        />
      )}
    </div>
  )
}
