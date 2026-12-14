import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { fastModeOption, modelName, modelsInUse, usePipeline } from '../../pipeline'
import { ServerWaiting } from '../../ui/server-waiting'
import { FastModeSetting } from '../fast-mode-setting'
import { ModelsSummary } from '../models-summary'
import { useModelCatalog } from '../use-model-catalog'
import { useRunningAnalysis } from '../use-running-analysis'
import { WorkflowBoard } from '../workflow-board'
import { WorkflowHeader } from '../workflow-header'
import { UPDATE_SERVER, useStyles, WAITING } from './workflow-screen.constants'
import type { WorkflowScreenProps } from './workflow-screen.types'

/** The analysis pipeline of the hub server: see it, and adjust what each step lets you adjust. */
export function WorkflowScreen({ onOpenProvider }: WorkflowScreenProps) {
  const styles = useStyles()
  const pipeline = usePipeline()
  const catalog = useModelCatalog()
  const analysis = useRunningAnalysis()
  const { state, error } = pipeline
  if (pipeline.waiting || !catalog.loaded || (state.status === 'loading' && !error))
    return <ServerWaiting label={WAITING} />
  const notices = error || state.status === 'absent'
  const fast = state.status === 'ready' ? fastModeOption(state.view) : undefined
  return (
    <div className={styles.screen}>
      <WorkflowHeader>
        {state.status === 'ready' && (
          <>
            {fast && (
              <FastModeSetting
                option={fast.option}
                onSave={(enabled) => void pipeline.saveOption(fast.step, fast.option.id, enabled)}
              />
            )}
            <ModelsSummary
              names={modelsInUse(state.view).map((model) => modelName(catalog.models, model))}
              onOpenProvider={onOpenProvider}
            />
          </>
        )}
      </WorkflowHeader>
      {notices && (
        <div className={styles.notices}>
          {error && (
            <MessageBar intent="error">
              <MessageBarBody>{error}</MessageBarBody>
            </MessageBar>
          )}
          {state.status === 'absent' && (
            <MessageBar intent="warning">
              <MessageBarBody>{UPDATE_SERVER}</MessageBarBody>
            </MessageBar>
          )}
        </div>
      )}
      {state.status === 'ready' && (
        <WorkflowBoard
          view={state.view}
          analysis={analysis}
          models={catalog.models}
          providers={catalog.providers}
          onSave={(step, option, value) => void pipeline.saveOption(step, option, value)}
        />
      )}
    </div>
  )
}
