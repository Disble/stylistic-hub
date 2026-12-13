import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { usePipeline } from '../../pipeline'
import { Page } from '../../ui/layout'
import { ServerWaiting } from '../../ui/server-waiting'
import { useModelCatalog } from '../use-model-catalog'
import { WorkflowBoard } from '../workflow-board'
import { UPDATE_SERVER, WAITING, WORKFLOW_DESCRIPTION } from './workflow-screen.constants'
import type { WorkflowScreenProps } from './workflow-screen.types'

/** The analysis pipeline of the hub server: see it, and adjust what each step lets you adjust. */
export function WorkflowScreen({ onOpenProvider }: WorkflowScreenProps) {
  const pipeline = usePipeline()
  const catalog = useModelCatalog()
  const { state, error } = pipeline
  if (pipeline.waiting || !catalog.loaded || (state.status === 'loading' && !error))
    return <ServerWaiting label={WAITING} />
  return (
    <Page title="Workflow" description={WORKFLOW_DESCRIPTION}>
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
      {state.status === 'ready' && (
        <WorkflowBoard
          view={state.view}
          models={catalog.models}
          providers={catalog.providers}
          onSave={(step, option, value) => void pipeline.saveOption(step, option, value)}
          onOpenProvider={onOpenProvider}
        />
      )}
    </Page>
  )
}
