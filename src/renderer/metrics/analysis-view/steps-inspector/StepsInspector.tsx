import { useMemo, useState } from 'react'
import { AnalysisTimeline } from '../analysis-timeline'
import { NO_STEPS, useAnalysisViewStyles } from '../analysis-view.constants'
import { rowsOf, stepsOf, totalMs } from '../analysis-view.helpers'
import type { StepsInspectorProps } from './steps-inspector.types'
import { StepPanel } from '../step-panel'

/**
 * The steps of one record as Metrics draws them: the steps in time and, for the step the author selects, its details,
 * what it received and returned and the suggestions it produced. The screen owns how the record is read and what
 * surrounds it.
 */
export function StepsInspector({ detail, empty = NO_STEPS }: StepsInspectorProps) {
  const styles = useAnalysisViewStyles()
  const [picked, setPicked] = useState<string>()
  const steps = useMemo(() => stepsOf(detail), [detail])
  const rows = useMemo(() => rowsOf(steps), [steps])
  const selected = steps.find((step) => step.key === picked) ?? steps[0]
  if (steps.length === 0) return <p className={styles.empty}>{empty}</p>
  return (
    <div className={styles.body}>
      <AnalysisTimeline
        rows={rows}
        totalMs={totalMs(detail.spans)}
        selected={selected!.key}
        onSelect={setPicked}
      />
      <StepPanel step={selected!} steps={steps} />
    </div>
  )
}
