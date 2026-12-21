import { Button, Link, Text } from '@fluentui/react-components'
import { useCallback, useMemo, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { useServerLoad } from '../../server-ready'
import { StatePill } from '../../ui/state-pill'
import { openedOf } from '../problem-analysis/problem-analysis.helpers'
import { START, TEST_PILLS, TestOutcome, spanLabel } from '../test-card'
import { isSpanTest } from '../test-verdict'
import { ChangeGroupView } from './ChangeGroupView'
import { EXPECTS, NO_EXPECTS, useStyles } from './planned-tests.constants'
import { costLine, groupsOf, introOf, replayedParts } from './planned-tests.helpers'
import type { PlannedTestProps } from './planned-tests.types'

/**
 * One test of step 2 in every state: the part it replays and what that costs, every change it makes grouped by step and
 * text, placed in the recorded prompt where the record holds it, and what the agent expects; while it is planned the
 * button that starts it, and once started whether it runs and what it came to.
 */
export function PlannedTest({ test, number, asked, onStart, onOpenPart }: PlannedTestProps) {
  const styles = useStyles()
  const span = isSpanTest(test)
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  useServerLoad(
    useCallback(
      async () => (span ? undefined : window.hub.observability.analysis(test.analysisId)),
      [span, test.analysisId]
    ),
    setDetail
  )
  const groups = useMemo(() => groupsOf(test, span ? undefined : detail), [span, test, detail])
  const intro = introOf(groups, span ? undefined : test.parts.length)
  const opened = !span && detail ? openedOf(detail) : undefined
  const pill = TEST_PILLS[test.state]
  const planned = test.state === 'planned'
  /** A finished test shows what it really spent, and only then in place of the estimate its plan gave. */
  const spent = test.state === 'done' && test.result !== null
  return (
    <section aria-label={`Test ${number}`} className={styles.card}>
      <div className={styles.head}>
        <span className={styles.side}>
          <Text as="h3" size={300} weight="semibold">
            Test {number}
          </Text>
          <StatePill text={pill.text} tone={pill.tone} />
          <span className={styles.quiet}>
            {span ? `Replays ${spanLabel(test)}` : `Replays ${replayedParts(test.parts, detail)}`}
            {opened && (
              <>
                {' of '}
                <Link as="button" onClick={onOpenPart}>
                  {opened.title}, {opened.day}
                </Link>
              </>
            )}
          </span>
        </span>
        <span className={styles.actions}>
          {!spent && <span className={styles.quiet}>{costLine(test.estimate)}</span>}
          {!span && <Button onClick={onOpenPart}>Open the part</Button>}
          {planned && (
            <Button appearance="primary" disabled={asked} onClick={onStart}>
              {asked ? START.asked : START.ready}
            </Button>
          )}
        </span>
      </div>
      {!planned && <TestOutcome test={test} asked={asked} onStart={onStart} />}
      <div className={styles.intro}>
        <span className={styles.name}>{intro.title}</span>
        {intro.text && <span className={styles.quiet}>{intro.text}</span>}
      </div>
      {groups.map((group) => (
        <ChangeGroupView key={group.key} group={group} located={!span} />
      ))}
      <div>
        <div className={styles.expectsTitle}>{EXPECTS}</div>
        <div className={test.expects === null ? styles.missing : undefined}>{test.expects ?? NO_EXPECTS}</div>
      </div>
    </section>
  )
}
