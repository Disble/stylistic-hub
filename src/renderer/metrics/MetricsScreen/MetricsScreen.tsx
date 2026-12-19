import { useState } from 'react'
import type { ObservabilityFilter } from '../../../shared/bridge'
import { ExploreView } from '../explore-view'
import { MetricsView } from '../metrics-view'
import type { OpenedAnalysis, ScreenView } from './metrics-screen.types'

/**
 * The Metrics screen: the views of the metrics (Metrics, Explore, and the analysis detail later) and what carries
 * the author from one to the next. Opening a breakdown row opens Explore on that row's filters; Explore's
 * breadcrumb comes back.
 */
export function MetricsScreen() {
  const [view, setView] = useState<ScreenView>({ name: 'metrics' })
  // The analysis the author asked to open from Explore. Its view does not exist yet: nothing reads it.
  const [, setAnalysis] = useState<OpenedAnalysis>()
  if (view.name === 'explore')
    return (
      <ExploreView
        filter={view.filter}
        onBack={() => setView({ name: 'metrics' })}
        onOpenAnalysis={(analysisId, label) => setAnalysis({ analysisId, label })}
      />
    )
  return <MetricsView onOpenExplore={(filter: ObservabilityFilter) => setView({ name: 'explore', filter })} />
}
