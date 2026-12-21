import { useState } from 'react'
import { TextBlock } from '../../metrics/analysis-view'
import { formatMoment } from '../../metrics/format'
import { Details, Section, Surface } from '../../ui/layout'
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
          <Surface key={name} size="small">
            <Section label={name} title={name} caption={when} captionTone="plain">
              {step ? (
                <>
                  <div className={styles.facts}>
                    <Details
                      size="medium"
                      gap={8}
                      tabular
                      items={factsOf(step).map(([term, value]) => ({ term, value }))}
                    />
                  </div>
                  {step.span.kind === 'model' && (
                    <TextBlock
                      title="Output"
                      size={`${step.suggestions.length} ${step.suggestions.length === 1 ? 'suggestion' : 'suggestions'}`}
                      text={shown(step.span.output)}
                      estimated={false}
                    />
                  )}
                </>
              ) : (
                <p className={styles.small}>This side did not run the step.</p>
              )}
            </Section>
          </Surface>
        ))}
      </div>
    </div>
  )
}
