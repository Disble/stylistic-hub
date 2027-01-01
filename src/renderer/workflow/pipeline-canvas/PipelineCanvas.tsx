import { Arrow } from '../arrow'
import { GroupBox } from '../group-box'
import { LiveBanner } from '../live-banner'
import { StepList } from '../step-list'
import { useFit } from '../use-fit'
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
 * on-request and learning groups side by side under it (the dashed arrow leaves the output for learning), and
 * the groups the hub does not know as sections connected to nothing. Nothing here
 * moves, adds, removes or turns off a step. The drawing is scaled to the space the window leaves it.
 */
export function PipelineCanvas({ steps, models, selectedId, onSelect, live }: PipelineCanvasProps) {
  const styles = useStyles()
  const { stage, frame, drawing } = useFit()
  const { row, learning, onRequest, others } = layoutSteps(steps)
  const last = row.length - 1
  const list = (listed: typeof steps, connected: boolean) => (
    <StepList
      steps={listed}
      models={models}
      selectedId={selectedId}
      onSelect={onSelect}
      live={live}
      connected={connected}
    />
  )
  return (
    <section aria-label="Workflow diagram" className={styles.canvas}>
      {live && (
        <div className={styles.banner}>
          <LiveBanner live={live} />
        </div>
      )}
      <div ref={stage} className={styles.stage}>
        <div ref={frame} className={styles.frame}>
          <div ref={drawing} className={styles.drawing}>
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
                        <div className={styles.source}>{content}</div>
                      ) : (
                        content
                      )}
                      {index < last && <Arrow className={styles.arrow} />}
                    </li>
                  )
                })}
              </ol>
              {(onRequest.length > 0 || learning.length > 0) && (
                <div className={styles.lower}>
                  {onRequest.length > 0 && (
                    <GroupBox variant="request" title={ON_REQUEST_LABEL} caption={ON_REQUEST_CAPTION}>
                      {list(onRequest, false)}
                    </GroupBox>
                  )}
                  {learning.length > 0 && (
                    <div className={styles.learning}>
                      <GroupBox variant="learning" title={LEARNING_LABEL} caption={LEARNING_CAPTION}>
                        {list(learning, false)}
                      </GroupBox>
                    </div>
                  )}
                </div>
              )}
              {learning.length > 0 && row.length > 0 && (
                <div className={styles.connector}>
                  <Arrow direction="down-dashed" className={styles.connectorArrow} />
                </div>
              )}
            </div>
            {others.length > 0 && (
              <div className={styles.below}>
                {others.map(({ group, steps: grouped }) => (
                  <GroupBox key={group} variant="other" title={groupLabel(group)}>
                    {list(grouped, false)}
                  </GroupBox>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
