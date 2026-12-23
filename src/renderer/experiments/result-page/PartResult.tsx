import { useState } from 'react'
import { DatasetHeader } from '../../datasets/dataset-header'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { ServerWaiting } from '../../ui/server-waiting'
import { useTestRecords } from '../use-test-records'
import { MissingRecord } from './MissingRecord'
import { PartTabs } from './PartTabs'
import { WAITING } from './result-page.constants'
import { describedBy, partLabel, titleOf, trailOf } from './result-page.helpers'
import type { TabKey, TestResultProps, TestView } from './result-page.types'
import { WholeAnalysis } from './WholeAnalysis'

/** A finished test of parts read against the two analyses it concerns: its header, and the tab or table the author is on. */
export function PartResult({ experiment, test, part, nav }: TestResultProps) {
  const header = useHeaderStyles()
  const records = useTestRecords(test.id, test.analysisId)
  const [tab, setTab] = useState<TabKey>('result')
  if (records.load.waiting) return <ServerWaiting label={WAITING} />
  if (!records.recorded || !records.replay)
    return <MissingRecord experiment={experiment} nav={nav} error={records.load.error} />

  const view: TestView = {
    test,
    number: experiment.tests.indexOf(test) + 1,
    recorded: records.recorded,
    replay: records.replay
  }
  const result = part === 'all' ? undefined : test.result?.parts[part]
  const several = (test.result?.parts.length ?? 0) > 1
  const label = result ? partLabel(view.recorded, result) : undefined
  const trail = trailOf({ experiment, test, nav, number: view.number, label, several, tab, setTab })
  return (
    <div className={header.screen}>
      <DatasetHeader crumbs={trail} title={titleOf(test, label)} description={describedBy(view, result)} />
      {result ? (
        <PartTabs view={view} result={result} tab={tab} onTab={setTab} />
      ) : (
        <WholeAnalysis view={view} onPart={(index) => nav.result(experiment.id, test.id, index)} />
      )}
    </div>
  )
}
