import { useState } from 'react'
import { DatasetCard } from '../../datasets/dataset-card'
import { FactList } from '../../datasets/fact-list'
import { formatMoment } from '../../metrics/format'
import { useStyles } from './result-page.constants'
import { factsOf, partIn, shown, stepEntries, stepOf } from './result-page.helpers'
import type { PartTabProps } from './result-page.types'

/**
 * The steps of one part, each with what the replay did with it, and for the one picked what it did on the day it was
 * recorded and what it did now, side by side.
 */
export function StepTab({ view, result }: PartTabProps) {
  const styles = useStyles()
  const entries = stepEntries(view.test, partIn(view.recorded, result), partIn(view.replay, result))
  const [picked, setPicked] = useState<string>()
  const current =
    entries.find(({ key }) => key === picked) ?? entries.find(({ key }) => key === 'correction') ?? entries[0]
  if (!current) return <p className={styles.small}>The record holds no step of this part.</p>
  const sides = [
    [
      'Recorded',
      `Analysis of ${formatMoment(view.recorded.spans.map(({ startedAt }) => startedAt).sort()[0] ?? '')}`,
      stepOf(view.recorded, result, current.key)
    ],
    [
      'Now',
      `Replay of ${formatMoment(view.test.finishedAt ?? view.test.createdAt)}`,
      stepOf(view.replay, result, current.key)
    ]
  ] as const
  return (
    <div className={styles.body}>
      <div className={styles.steps}>
        {entries.map(({ key, label, state }, index) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === current.key}
            className={`${styles.stepButton} ${key === current.key ? styles.stepOn : ''}`}
            onClick={() => setPicked(key)}
          >
            <span>
              {index + 1}. {label}
            </span>
            <span className={styles.small}>{state}</span>
          </button>
        ))}
      </div>
      <div className={styles.sides}>
        {sides.map(([name, when, step]) => (
          <DatasetCard key={name} label={name} title={name} subtitle={when}>
            {step ? (
              <>
                <div className={styles.facts}>
                  <FactList gap={8} facts={factsOf(step)} />
                </div>
                {step.span.kind === 'model' && <pre className={styles.output}>{shown(step.span.output)}</pre>}
              </>
            ) : (
              <p className={styles.small}>This side did not run the step.</p>
            )}
          </DatasetCard>
        ))}
      </div>
    </div>
  )
}
