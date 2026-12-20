import { tokens } from '@fluentui/react-components'
import { CheckmarkCircle32Filled, DismissCircle32Filled, Warning16Regular } from '@fluentui/react-icons'
import { MarkedText } from '../../datasets/marked-text'
import { ExploreTable } from '../../metrics/explore-view/explore-table'
import { StatePill } from '../../ui/state-pill'
import { findProblem } from '../problem-step/problem-step.helpers'
import { FROM_CURRENT } from '../test-card'
import { verdictOf } from '../test-verdict'
import { CannotTell } from './CannotTell'
import { VerdictBox } from './VerdictBox'
import { LEGEND, MOVED_COLUMNS, useStyles } from './result-page.constants'
import { addedParagraph, introOf, movedRows } from './result-page.helpers'
import type { PartTabProps } from './result-page.types'

/**
 * The result of one part, as the mockup draws it: the verdict with the watched point before and now, the counts of
 * the rest of the part, the suggestions the author never saw, what the record could not keep, and what no test tells.
 */
export function ResultTab({ view, result }: PartTabProps) {
  const styles = useStyles()
  const { test, recorded } = view
  const { comparison, fromCurrent } = result
  const verdict = verdictOf(result)
  const found =
    test.watchedSuggestionId && comparison.watched
      ? findProblem(recorded, {
          suggestionId: test.watchedSuggestionId,
          analysisId: test.analysisId,
          chunkId: result.chunkId,
          part: result.part
        })
      : undefined
  const { watched } = comparison
  const warnings = [
    ...(comparison.label === null
      ? ['This part has too few accepted suggestions for a reading of its count.']
      : []),
    ...(fromCurrent.length > 0
      ? [
          `The record did not keep ${fromCurrent.map((kept) => FROM_CURRENT[kept]).join(' and ')}, so today's was used.`
        ]
      : [])
  ]
  return (
    <div className={styles.body}>
      <VerdictBox verdict={verdict}>
        {found?.paragraph && (
          <div className={styles.quote}>
            <span className={styles.quoteLabel}>Objective</span>
            <MarkedText
              paragraph={found.paragraph}
              selectedId={test.watchedSuggestionId ?? undefined}
              decisions={false}
            />
          </div>
        )}
        {watched && (
          <div className={styles.tiles}>
            <div className={styles.tile}>
              <span className={styles.small}>Before</span>
              <span className={styles.tileValue}>
                <DismissCircle32Filled fontSize={16} color={tokens.colorPaletteRedForeground1} /> A suggestion
                touched it
              </span>
              <span className={styles.small}>Recorded analysis</span>
            </div>
            <div className={styles.tile}>
              <span className={styles.small}>Now</span>
              <span className={styles.tileValue}>
                {watched.repeated ? (
                  <DismissCircle32Filled fontSize={16} color={tokens.colorPaletteRedForeground1} />
                ) : (
                  <CheckmarkCircle32Filled fontSize={16} color={tokens.colorPaletteGreenForeground1} />
                )}
                {watched.repeated ? 'A suggestion touched it' : 'No suggestion'}
              </span>
              <span className={styles.small}>This replay</span>
            </div>
            <div className={styles.tile}>
              <span className={styles.small}>Expected</span>
              <span className={styles.tileValue}>No suggestion touches this point</span>
              <span className={styles.small}>
                {watched.repeated ? 'Now does not match what you expect' : 'Now matches what you expect'}
              </span>
            </div>
          </div>
        )}
      </VerdictBox>

      <section aria-label="What moved" style={{ display: 'contents' }}>
        <div>
          <h2 className={styles.heading}>What moved in the rest of this part</h2>
          <p className={styles.small}>{introOf(comparison, test.watchedSuggestionId !== null)}</p>
        </div>
        <ExploreTable
          label="What moved in the rest of this part"
          columns={MOVED_COLUMNS}
          rows={movedRows(result, view.test.parts.length === 1 ? test.result?.cost : undefined)}
          sorted=""
        />
        <div className={styles.legend}>
          {LEGEND.map(([label, text, meaning]) => (
            <span key={label} className={styles.legendItem}>
              <StatePill
                text={text}
                tone={label === 'normal' ? 'neutral' : label === 'doubtful' ? 'brand' : 'danger'}
              />
              <span className={styles.small}>{meaning}</span>
            </span>
          ))}
        </div>
      </section>

      <section aria-label="New suggestions" style={{ display: 'contents' }}>
        <div>
          <h2 className={styles.heading}>New suggestions, {comparison.added.length}</h2>
          <p className={styles.small}>
            Nobody has accepted or rejected these, so they are listed and not judged.
          </p>
        </div>
        {comparison.added.length > 0 && (
          <ul className={styles.list}>
            {comparison.added.map((added, index) => (
              <li key={index} className={styles.listItem}>
                <MarkedText paragraph={addedParagraph(added, index)} decisions={false} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {warnings.length > 0 && (
        <section aria-label="Warnings" style={{ display: 'contents' }}>
          <h2 className={styles.heading}>Warnings</h2>
          {warnings.map((warning) => (
            <div key={warning} role="note" className={styles.warning}>
              <Warning16Regular color={tokens.colorPaletteRedForeground1} /> {warning}
            </div>
          ))}
        </section>
      )}
      <CannotTell />
    </div>
  )
}
