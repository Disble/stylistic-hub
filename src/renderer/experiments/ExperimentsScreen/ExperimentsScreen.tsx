import { useMemo, useState } from 'react'
import { CanvasScreen } from '../canvas-screen'
import type { ExperimentNav } from '../experiment-nav'
import { ExperimentPage } from '../experiment-page'
import { ExperimentsList } from '../experiments-list'
import { ProblemView } from './ProblemView'
import { ReportPage } from '../report-page'
import { ResultPage } from '../result-page'
import { TestsPage } from '../tests-page'
import type { ExperimentsScreenProps, View } from './experiments-screen.types'

/**
 * The Experiments screen: the list of experiments the agent opened, the page of the one the author opens from it, and
 * the screens that page leads to: its canvas, the final report, every test, the result of a test and the recorded
 * analysis it started from. Each is read from the server when it is shown, so coming back finds the experiment as the
 * store keeps it.
 */
export function ExperimentsScreen({ initialId }: ExperimentsScreenProps = {}) {
  const [view, setView] = useState<View>(() =>
    initialId ? { kind: 'page', id: initialId } : { kind: 'list' }
  )
  const nav: ExperimentNav = useMemo(
    () => ({
      list: () => setView({ kind: 'list' }),
      page: (id) => setView({ kind: 'page', id }),
      report: (id) => setView({ kind: 'report', id }),
      tests: (id) => setView({ kind: 'tests', id }),
      result: (id, testId, part) => setView({ kind: 'result', id, testId, part })
    }),
    []
  )
  switch (view.kind) {
    case 'list':
      return <ExperimentsList onOpen={nav.page} />
    case 'canvas':
      return (
        <CanvasScreen
          key={view.id}
          id={view.id}
          onList={nav.list}
          onBack={() => nav.page(view.id)}
          onFinished={() => nav.report(view.id)}
        />
      )
    case 'report':
      return <ReportPage key={view.id} experimentId={view.id} nav={nav} />
    case 'tests':
      return <TestsPage key={view.id} experimentId={view.id} nav={nav} />
    case 'result':
      return (
        <ResultPage
          key={`${view.testId}|${view.part}`}
          experimentId={view.id}
          testId={view.testId}
          part={view.part}
          nav={nav}
        />
      )
    case 'analysis':
      return (
        <ProblemView
          key={view.id}
          id={view.id}
          suggestion={view.suggestion}
          testId={view.testId}
          onBack={() => nav.page(view.id)}
        />
      )
    case 'page':
      return (
        <ExperimentPage
          key={view.id}
          id={view.id}
          onBack={nav.list}
          onOpenCanvas={() => setView({ kind: 'canvas', id: view.id })}
          onOpenAnalysis={(suggestion) => setView({ kind: 'analysis', id: view.id, suggestion })}
          onOpenPart={(testId) => setView({ kind: 'analysis', id: view.id, suggestion: false, testId })}
          onOpenReport={() => nav.report(view.id)}
          onOpenTests={() => nav.tests(view.id)}
        />
      )
  }
}
