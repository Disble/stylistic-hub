import { Link, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { ViewTabs } from '../../ui/view-tabs'
import { useHeaderStyles } from '../explore-view/header-styles'
import { DETAIL_TABS, WAITING, useAnalysisViewStyles } from './analysis-view.constants'
import { headerLine, tilesOf } from './analysis-view.helpers'
import type { AnalysisViewProps, DetailTab } from './analysis-view.types'
import { StepsInspector } from './steps-inspector'
import { TextInspector } from './text-inspector'

/**
 * The detail of one analysis: its steps in time, and for the step the author selects, its details, what it received
 * and returned and the suggestions it produced, or the stored text of its parts and the decisions on its suggestions.
 * Opened from an Explore row; the breadcrumb goes back to Explore or to the metrics.
 */
export function AnalysisView({ analysisId, label, onOpenMetrics, onOpenExplore }: AnalysisViewProps) {
  const styles = useAnalysisViewStyles()
  const header = useHeaderStyles()
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  const [tab, setTab] = useState<DetailTab>('steps')
  const load = useCallback(() => window.hub.observability.analysis(analysisId), [analysisId])
  const { waiting, error } = useServerLoad(load, setDetail)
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
      {detail && (
        <>
          <ViewTabs className={styles.tabs} tabs={DETAIL_TABS} selected={tab} onSelect={setTab} />
          <div style={{ display: tab === 'steps' ? 'contents' : 'none' }}>
            <StepsInspector detail={detail} />
          </div>
          {tab === 'text' && <TextInspector detail={detail} />}
        </>
      )}
    </div>
  )
}
