import { useState } from 'react'
import { modelsInUse } from '../../pipeline'
import { modelName } from '../model-names'
import { ModelsSummary } from '../models-summary'
import { PipelineCanvas } from '../pipeline-canvas'
import { StepPanel } from '../step-panel'
import { useStyles } from './workflow-board.constants'
import type { WorkflowBoardProps } from './workflow-board.types'

/** The pipeline of a server that describes it: which models its AI steps use, the canvas, and the picked step. */
export function WorkflowBoard({ view, models, providers, onSave, onOpenProvider }: WorkflowBoardProps) {
  const styles = useStyles()
  const [pickedId, setPickedId] = useState<string>()
  const picked = view.steps.find((step) => step.id === pickedId)
  const inUse = modelsInUse(view)
  return (
    <>
      <ModelsSummary names={inUse.map((model) => modelName(models, model))} onOpenProvider={onOpenProvider} />
      <div className={styles.board}>
        <PipelineCanvas steps={view.steps} models={models} selectedId={pickedId} onSelect={setPickedId} />
        <StepPanel
          key={picked?.id}
          step={picked}
          models={models}
          providers={providers}
          sharedModel={inUse.length === 1}
          onSave={(option, value) => picked && onSave(picked.id, option, value)}
        />
      </div>
    </>
  )
}
