import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { ServerWaiting } from '../../ui/server-waiting'
import { ProblemAnalysis } from '../problem-analysis'
import { useExperiment } from '../use-experiment'
import { targetOf } from './experiments-screen.helpers'

/**
 * The Datasets screens of a recorded analysis opened from an experiment: the one its first step starts from, or, with
 * `testId`, the one a test replays, at its first part.
 */
export function ProblemView({
  id,
  suggestion,
  testId,
  onBack
}: {
  id: string
  suggestion: boolean
  testId?: string | undefined
  onBack: () => void
}) {
  const { detail, load } = useExperiment(id)
  if (load.waiting) return <ServerWaiting label="Starting the hub server…" />
  const target = detail && targetOf(detail, testId)
  if (!detail || !target)
    return (
      <MessageBar intent="error">
        <MessageBarBody>{load.error ?? 'This experiment started from no suggestion.'}</MessageBarBody>
      </MessageBar>
    )
  return <ProblemAnalysis problem={target} from={detail.name} suggestion={suggestion} onBack={onBack} />
}
