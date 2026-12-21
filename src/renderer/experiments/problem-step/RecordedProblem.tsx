import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { type ReactNode, useCallback, useMemo, useState } from 'react'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'
import { DecisionMark } from '../../datasets/decision-mark'
import { FactList } from '../../datasets/fact-list'
import { MarkedText, Quote } from '../../datasets/marked-text'
import { useServerLoad } from '../../server-ready'
import { MADE_BY_UNKNOWN, NO_REASON, NOT_RECORDED, READING, useStyles } from './problem-step.constants'
import { captionOf, findProblem, madeByOf } from './problem-step.helpers'
import type { RecordedProblemProps } from './problem-step.types'

/**
 * The suggestion in its paragraph, read from the record, beside what it changes, what the author decided, its category,
 * the model's reason and the step and prompt that made it; under them where it is, and the ways into the part and into
 * why it was suggested.
 */
export function RecordedProblem({ problem, onOpenAnalysis }: RecordedProblemProps) {
  const styles = useStyles()
  const [detail, setDetail] = useState<ObservabilityAnalysisDetail>()
  const load = useServerLoad(
    useCallback(() => window.hub.observability.analysis(problem.analysisId), [problem.analysisId]),
    setDetail
  )
  const found = useMemo(() => (detail ? findProblem(detail, problem) : undefined), [detail, problem])
  if (load.error)
    return (
      <MessageBar intent="error">
        <MessageBarBody>{load.error}</MessageBarBody>
      </MessageBar>
    )
  if (!detail) return <p className={styles.quiet}>{READING}</p>
  if (!found) return <p className={styles.quiet}>{NOT_RECORDED}</p>
  const { suggestion } = found
  const made = madeByOf(found)
  return (
    <>
      <div className={styles.problem}>
        {found.paragraph && (
          <div className={styles.text}>
            <MarkedText paragraph={found.paragraph} selectedId={undefined} decisions />
          </div>
        )}
        <div className={styles.facts}>
          <FactList
            gap={6}
            facts={[
              ['Original', <Quote>{suggestion.anchor}</Quote>],
              ...(suggestion.replacement === undefined
                ? []
                : [
                    [
                      'Replacement',
                      <Quote key="replacement" strong>
                        {suggestion.replacement}
                      </Quote>
                    ] as [string, ReactNode]
                  ]),
              ['Your decision', <DecisionMark decision={suggestion.decision} />],
              ['Category', found.category],
              ['Reason the model gave', suggestion.reason ?? NO_REASON],
              [
                'Made by',
                made ? (
                  <>
                    {made.step}
                    {made.version && (
                      <>
                        {' · prompt '}
                        <code className={styles.code}>{made.version}</code>
                      </>
                    )}
                  </>
                ) : (
                  MADE_BY_UNKNOWN
                )
              ]
            ]}
          />
        </div>
      </div>
      <div className={styles.foot}>
        <div className={styles.caption}>{captionOf(found)}</div>
        <div className={styles.buttons}>
          <Button onClick={() => onOpenAnalysis(false)}>Open the part</Button>
          <Button onClick={() => onOpenAnalysis(true)}>Why it was suggested</Button>
        </div>
      </div>
    </>
  )
}
