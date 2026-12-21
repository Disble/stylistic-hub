import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DatasetCard } from '../../datasets/dataset-card'
import { DatasetHeader } from '../../datasets/dataset-header'
import { FactList } from '../../datasets/fact-list'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { formatLocalDay, formatMoment } from '../../metrics/format'
import { EXPECTS, NO_EXPECTS } from '../planned-tests/planned-tests.constants'
import { changeLine, spanLabel } from '../test-card'
import { SPAN_MISSING, SPAN_NO_VERDICT, useStyles } from './result-page.constants'
import { answerText, provenanceFacts } from './result-page.helpers'
import type { SpanResultProps } from './result-page.types'

/**
 * What a finished test of one recorded model step came to: the answer the record kept and the answer sent again, each
 * with the model, tier and prompt version it ran with, and what the agent expected; no verdict and no score.
 */
export function SpanResult({ experiment, test, nav }: SpanResultProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const span = test.result?.span ?? undefined
  const number = experiment.tests.indexOf(test) + 1
  const name = span ? `recorded step ${span.step}` : spanLabel(test)
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: 'Experiments', onOpen: nav.list },
          { label: experiment.name, onOpen: () => nav.page(experiment.id) },
          { label: `Test ${number} · ${name}` }
        ]}
        title={`Test of ${formatLocalDay(test.finishedAt ?? test.createdAt)}, ${name}`}
        description={[
          `tested on ${formatMoment(test.finishedAt ?? test.createdAt)}`,
          `changed: ${changeLine(test.edits)}`
        ].join(' · ')}
      />
      {!span ? (
        <div className={styles.notices}>
          <MessageBar intent="info">
            <MessageBarBody>{SPAN_MISSING}</MessageBarBody>
          </MessageBar>
        </div>
      ) : (
        <div className={styles.body}>
          <section aria-label="Expectation">
            <h2 className={styles.heading}>{EXPECTS}</h2>
            <p className={test.expects === null ? styles.missing : styles.line}>
              {test.expects ?? NO_EXPECTS}
            </p>
          </section>
          <div className={styles.sides}>
            <DatasetCard label="Recorded" title="Recorded">
              <FactList gap={8} facts={provenanceFacts(span.provenance.recorded)} />
              <pre className={styles.output}>{answerText(span.before)}</pre>
            </DatasetCard>
            <DatasetCard label="Replay" title="Replay">
              <FactList gap={8} facts={provenanceFacts(span.provenance.replay)} />
              <pre className={styles.output}>{answerText(span.after)}</pre>
            </DatasetCard>
          </div>
          <p className={styles.small}>{SPAN_NO_VERDICT}</p>
        </div>
      )}
    </div>
  )
}
