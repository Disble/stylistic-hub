import { Link, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useMemo, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { useHeaderStyles } from '../explore-view/header-styles'
import { AnalysisTimeline } from './analysis-timeline'
import { NO_STEPS, WAITING, useStyles } from './analysis-view.constants'
import { headerLine, rowsOf, stepsOf, tilesOf, totalMs } from './analysis-view.helpers'
import type { AnalysisViewProps } from './analysis-view.types'
import { StepPanel } from './step-panel'

/**
 * The detail of one analysis: its steps in time, and for the step the author selects, its details, what it received
 * and returned and the suggestions it produced. Opened from an Explore row; the breadcrumb goes back to Explore or
 * to the metrics.
 */
export function AnalysisView({ analysisId, label, onOpenMetrics, onOpenExplore }: AnalysisViewProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  const [picked, setPicked] = useState<string>()
  const load = useCallback(() => window.hub.observability.analysis(analysisId), [analysisId])
  const { waiting, error } = useServerLoad(load, setDetail)
  const steps = useMemo(() => (detail ? stepsOf(detail) : []), [detail])
  const rows = useMemo(() => rowsOf(steps), [steps])
  const selected = steps.find((step) => step.key === picked) ?? steps[0]
  if (waiting) return <ServerWaiting label={WAITING} />

  return (
    <div className={header.screen}>
      <header className={header.band}>
        <div className={header.heading}>
          <nav aria-label="Breadcrumb" className={header.crumbs}>
            <Link as="button" className={header.crumb} onClick={onOpenMetrics}>
              Metrics
            </Link>{' '}
            <span aria-hidden="true">›</span>{' '}
            <Link as="button" className={header.crumb} onClick={onOpenExplore}>
              Explore
            </Link>{' '}
            <span aria-hidden="true">›</span> {label}
          </nav>
          <h1 className={header.title}>Analysis of {label}</h1>
          {detail && <p className={styles.line}>{headerLine(detail)}</p>}
        </div>
        {detail && (
          <dl className={styles.tiles}>
            {tilesOf(detail).map(([name, value]) => (
              <div key={name}>
                <dt className={styles.tileLabel}>{name}</dt>
                <dd className={styles.tileValue}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>
      {error && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      {detail && steps.length === 0 && <p className={styles.empty}>{NO_STEPS}</p>}
      {detail && steps.length > 0 && (
        <div className={styles.body}>
          <AnalysisTimeline
            rows={rows}
            totalMs={totalMs(detail.spans)}
            selected={selected!.key}
            onSelect={setPicked}
          />
          <StepPanel step={selected!} steps={steps} />
        </div>
      )}
    </div>
  )
}
