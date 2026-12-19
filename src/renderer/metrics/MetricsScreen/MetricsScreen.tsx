import { useState } from 'react'
import type { ObservabilityFilter } from '../../../shared/bridge'
import { AnalysisView } from '../analysis-view'
import { ExploreView } from '../explore-view'
import type { ExploreList } from '../explore-view/explore-lists'
import { MetricsView } from '../metrics-view'
import type { MetricsScreenProps, ScreenView } from './metrics-screen.types'

/**
 * The Metrics screen: the views of the metrics (Metrics, Explore and the analysis detail) and what carries the
 * author from one to the next. Opening a breakdown row opens Explore on that row's filters; opening an analysis
 * from Explore shows it, and its breadcrumb comes back to Explore, which was kept (hidden) with its list, filters
 * and search as the author left them, or to the metrics.
 */
export function MetricsScreen({ onOpenProgress }: MetricsScreenProps) {
  const [view, setView] = useState<ScreenView>({ name: 'metrics' })
  if (view.name === 'metrics')
    return (
      <MetricsView
        onOpenExplore={(filter: ObservabilityFilter, list?: ExploreList) =>
          setView({ name: 'explore', filter, ...(list && { list }) })
        }
        onOpenProgress={onOpenProgress}
      />
    )
  const { filter, list } = view
  return (
    <>
      <div style={{ display: view.name === 'explore' ? 'contents' : 'none' }}>
        <ExploreView
          filter={filter}
          list={list}
          onBack={() => setView({ name: 'metrics' })}
          onOpenAnalysis={(analysisId, label) =>
            setView({ name: 'analysis', filter, ...(list && { list }), analysisId, label })
          }
        />
      </div>
      {view.name === 'analysis' && (
        <AnalysisView
          key={view.analysisId}
          analysisId={view.analysisId}
          label={view.label}
          onOpenMetrics={() => setView({ name: 'metrics' })}
          onOpenExplore={() => setView({ name: 'explore', filter, ...(list && { list }) })}
        />
      )}
    </>
  )
}
