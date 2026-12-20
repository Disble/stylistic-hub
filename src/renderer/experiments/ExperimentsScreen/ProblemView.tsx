import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { ServerWaiting } from '../../ui/server-waiting'
import { ProblemAnalysis } from '../problem-analysis'
import { useExperiment } from '../use-experiment'

/** The Datasets screens of the recorded analysis an experiment starts from, opened from its first step. */
export function ProblemView({
  id,
  suggestion,
  onBack
}: {
  id: string
  suggestion: boolean
  onBack: () => void
}) {
  const { detail, load } = useExperiment(id)
  if (load.waiting) return <ServerWaiting label="Starting the hub server…" />
  if (!detail?.problem)
    return (
      <MessageBar intent="error">
        <MessageBarBody>{load.error ?? 'This experiment started from no suggestion.'}</MessageBarBody>
      </MessageBar>
    )
  return (
    <ProblemAnalysis problem={detail.problem} from={detail.name} suggestion={suggestion} onBack={onBack} />
  )
}
