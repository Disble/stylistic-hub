import { Details, Section, Surface } from '../../ui/layout'
import { useStyles } from './result-page.constants'
import { provenanceFacts, shown } from './result-page.helpers'
import type { SpanProvenance } from './result-page.types'

/** One side of a replayed step: the model, tier and prompt version it ran with, and the answer it kept. */
export function ProvenanceSide({
  label,
  provenance,
  answer
}: {
  label: string
  provenance: SpanProvenance
  answer: unknown
}) {
  const styles = useStyles()
  return (
    <Surface size="small">
      <Section label={label} title={label}>
        <Details
          size="medium"
          gap={8}
          tabular
          items={provenanceFacts(provenance).map(([term, value]) => ({
            term,
            value
          }))}
        />
        <pre className={styles.output}>{shown(JSON.stringify(answer, null, 2))}</pre>
      </Section>
    </Surface>
  )
}
