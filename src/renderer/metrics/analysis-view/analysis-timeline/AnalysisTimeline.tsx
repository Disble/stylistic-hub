import { mergeClasses } from '@fluentui/react-components'
import { formatCost, formatDuration, formatStepTokens } from '../../format'
import { GROUP_COLOR, INDENT, LEGEND, useStyles } from './analysis-timeline.constants'
import { barOf, ticksOf } from './analysis-timeline.helpers'
import type { AnalysisTimelineProps } from './analysis-timeline.types'

/**
 * The steps of an analysis in time, as the mockup draws them: a scale over one row per step, each with a bar
 * placed by when the step started and how long it took, and its tokens, cost and time. Picking a row selects it.
 */
export function AnalysisTimeline({ rows, totalMs, selected, onSelect }: AnalysisTimelineProps) {
  const styles = useStyles()
  return (
    <section aria-label="Steps" className={styles.section}>
      <div className={styles.top}>
        <div>
          <h2 className={styles.title}>Steps</h2>
          <span className={styles.hint}>
            When each step ran and how long it took. Select one to see what it received and returned.
          </span>
        </div>
        <div className={styles.legend}>
          {LEGEND.map(({ text, color }) => (
            <span key={text} className={styles.legendItem}>
              <span aria-hidden="true" className={styles.swatch} style={{ backgroundColor: color }} />
              {text}
            </span>
          ))}
        </div>
      </div>
      <div className={styles.card}>
        <div className={styles.grid}>
          <div aria-hidden="true" className={styles.head}>
            <span className={styles.name}>Step</span>
            <span className={styles.scale}>
              {ticksOf(totalMs).map((tick, index) => (
                <span key={index}>{tick}</span>
              ))}
            </span>
            <span className={styles.tokens}>Tokens</span>
            <span className={styles.cost}>Cost</span>
            <span className={styles.time}>Time</span>
          </div>
          {rows.map((row) => {
            const step = row.kind === 'step'
            const on = step && row.key === selected
            const color = step ? LEGEND[row.model ? 0 : 1].color : GROUP_COLOR
            const cells = (
              <>
                <span className={styles.name} style={{ paddingLeft: row.depth * INDENT }}>
                  {row.name}
                </span>
                <span className={styles.track}>
                  <span
                    data-testid="bar"
                    className={styles.bar}
                    style={{
                      ...barOf(row.offsetMs, row.durationMs, totalMs),
                      backgroundColor: color,
                      ...(!step && { top: 4, height: 4 })
                    }}
                  />
                </span>
                <span className={styles.tokens}>
                  {row.tokens === null ? '' : formatStepTokens(row.tokens)}
                </span>
                <span className={styles.cost}>{row.cost === null ? '' : formatCost(row.cost)}</span>
                <span className={styles.time}>{formatDuration(row.durationMs)}</span>
              </>
            )
            return step ? (
              <button
                key={row.key}
                data-testid="row"
                type="button"
                aria-pressed={on}
                className={mergeClasses(styles.row, on && styles.rowOn)}
                onClick={() => onSelect(row.key)}
              >
                {cells}
              </button>
            ) : (
              <div key={row.key} data-testid="row" className={mergeClasses(styles.row, styles.group)}>
                {cells}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
