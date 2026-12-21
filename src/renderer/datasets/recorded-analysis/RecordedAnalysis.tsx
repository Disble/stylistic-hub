import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useMemo, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { stepsOf } from '../../metrics/analysis-view'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { useServerLoad } from '../../server-ready'
import { ServerWaiting } from '../../ui/server-waiting'
import { AnalysisPage } from '../analysis-page'
import { DatasetHeader } from '../dataset-header'
import { partsOf } from '../recorded-parts'
import { SuggestionPage } from '../suggestion-page'
import { WAITING, useStyles } from './recorded-analysis.constants'
import type { RecordedAnalysisProps } from './recorded-analysis.types'

/**
 * One recorded analysis, read once: its parts and suggestions, and the screen of the suggestion the author opens from
 * them. Going back from the suggestion finds the analysis as it was, with the same part and suggestion selected.
 */
export function RecordedAnalysis({
  opened,
  from = 'Datasets',
  initial,
  onBack,
  onStartExperiment
}: RecordedAnalysisProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  const [partKey, setPartKey] = useState(initial?.partKey)
  const [selectedId, setSelectedId] = useState(initial?.suggestionId)
  const [showing, setShowing] = useState(initial?.showing ?? false)
  const load = useServerLoad(
    useCallback(() => window.hub.observability.analysis(opened.analysisId), [opened.analysisId]),
    setDetail
  )
  const parts = useMemo(() => (detail ? partsOf(detail) : []), [detail])
  const steps = useMemo(() => (detail && detail.spans.length > 0 ? stepsOf(detail) : []), [detail])
  if (load.waiting) return <ServerWaiting label={WAITING} />
  if (!detail)
    return (
      <div className={header.screen}>
        <DatasetHeader crumbs={[{ label: from, onOpen: onBack }]} title={opened.title} description="" />
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{load.error}</MessageBarBody>
          </MessageBar>
        </div>
      </div>
    )

  const part = parts.find((entry) => entry.key === partKey) ?? parts[0]
  const suggestion = part?.suggestions.find((entry) => entry.id === selectedId) ?? part?.suggestions[0]
  if (showing && part && suggestion)
    return (
      <SuggestionPage
        opened={opened}
        from={from}
        part={part}
        suggestion={suggestion}
        steps={steps}
        onBack={onBack}
        onOpenAnalysis={() => setShowing(false)}
        onStartExperiment={onStartExperiment}
      />
    )
  return (
    <AnalysisPage
      opened={opened}
      from={from}
      parts={parts}
      part={part}
      selectedId={suggestion?.id}
      onPart={(key) => {
        setPartKey(key)
        setSelectedId(undefined)
      }}
      onSelect={setSelectedId}
      onOpenSuggestion={() => setShowing(true)}
      onBack={onBack}
    />
  )
}
