import { Arrow } from '../arrow'
import { GroupBox } from '../group-box'
import { StepList } from '../step-list'
import {
  ANALYSIS_CAPTION,
  ANALYSIS_LABEL,
  LEARNING_CAPTION,
  LEARNING_LABEL,
  ON_REQUEST_CAPTION,
  ON_REQUEST_LABEL,
  ROW_LABEL,
  useStyles
} from './pipeline-canvas.constants'
import { groupLabel, layoutSteps } from './pipeline-canvas.helpers'
import type { PipelineCanvasProps } from './pipeline-canvas.types'

/**
 * The pipeline as the server describes it: the input, the analysis box and the output in a connected row, the
 * learning group under it, and the on-request and unknown groups as sections connected to nothing. Nothing here
 * moves, adds, removes or turns off a step.
 */
export function PipelineCanvas({ steps, models, selectedId, onSelect }: PipelineCanvasProps) {
  const styles = useStyles()
  const { row, learning, onRequest, others } = layoutSteps(steps)
  const last = row.length - 1
  const list = (listed: typeof steps, connected: boolean) => (
    <StepList
      steps={listed}
      models={models}
      selectedId={selectedId}
      onSelect={onSelect}
      connected={connected}
    />
  )
  return (
    <section aria-label="Workflow diagram" className={styles.canvas}>
      <div className={styles.flow}>
        <ol aria-label={ROW_LABEL} className={styles.row}>
          {row.map(({ group, steps: grouped }, index) => {
            const content =
              group === 'analysis' ? (
                <GroupBox variant="analysis" title={ANALYSIS_LABEL} caption={ANALYSIS_CAPTION}>
                  {list(grouped, true)}
                </GroupBox>
              ) : (
                list(grouped, true)
              )
            return (
              <li key={group} className={styles.rowItem}>
                {index === last && learning.length > 0 ? (
                  <div className={styles.source}>
                    <div className={styles.spacer} />
                    {content}
                    <div className={styles.tail}>
                      <div className={styles.tailLine} />
                    </div>
                  </div>
                ) : (
                  content
                )}
                {index < last && <Arrow className={styles.arrow} />}
              </li>
            )
          })}
        </ol>
        {learning.length > 0 && (
          <div className={styles.learning}>
            <div className={styles.landing}>
              <Arrow direction="down-dashed" />
            </div>
            <GroupBox variant="learning" title={LEARNING_LABEL} caption={LEARNING_CAPTION}>
              {list(learning, false)}
            </GroupBox>
          </div>
        )}
      </div>
      <div className={styles.below}>
        {onRequest.length > 0 && (
          <GroupBox variant="request" title={ON_REQUEST_LABEL} caption={ON_REQUEST_CAPTION}>
            {list(onRequest, false)}
          </GroupBox>
        )}
        {others.map(({ group, steps: grouped }) => (
          <GroupBox key={group} variant="other" title={groupLabel(group)}>
            {list(grouped, false)}
          </GroupBox>
        ))}
      </div>
    </section>
  )
}
