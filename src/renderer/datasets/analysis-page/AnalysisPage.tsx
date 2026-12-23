import { Button } from '@fluentui/react-components'
import { useMemo } from 'react'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { Section, Surface } from '../../ui/layout'
import { DatasetHeader } from '../dataset-header'
import { MarkedLegend } from '../marked-legend'
import { MarkedText } from '../marked-text'
import { PartPicker } from '../part-picker'
import { SuggestionFacts } from '../suggestion-facts'
import { paragraphName, paragraphsOf, producedBy, stepLabel } from '../recorded-parts'
import { NO_PARTS, PICK_HINT, useStyles } from './analysis-page.constants'
import { decidedLine, sizeOf, unplacedLine } from './analysis-page.helpers'
import type { AnalysisPageProps } from './analysis-page.types'

/**
 * The analysis of the mockup: the parts, the text of the open part as the corrector marked it with what the author
 * decided on each suggestion, and the selected suggestion beside it with the way to its why.
 */
export function AnalysisPage({
  opened,
  from,
  parts,
  part,
  selectedId,
  onPart,
  onSelect,
  onOpenSuggestion,
  onBack
}: AnalysisPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const paragraphs = useMemo(() => (part ? paragraphsOf(part) : []), [part])
  const selected = part?.suggestions.find((suggestion) => suggestion.id === selectedId)
  const total = parts.reduce((sum, entry) => sum + entry.suggestions.length, 0)
  const unplaced = part?.suggestions.filter((suggestion) => !suggestion.at).length ?? 0
  const maker = part && selected && producedBy(part, selected)

  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[{ label: from, onOpen: onBack }, { label: `${opened.title}, ${opened.day}` }]}
        title={opened.title}
        description={`Analysis of ${opened.moment} · ${parts.length} ${parts.length === 1 ? 'part' : 'parts'} · ${total} suggestions. The text as the corrector marked it, with what you decided on each suggestion.`}
      />
      {!part && <p className={styles.note}>{NO_PARTS}</p>}
      {part && (
        <div className={styles.body}>
          <PartPicker parts={parts} selectedKey={part.key} onSelect={onPart} />
          <div className={styles.columns}>
            <section aria-label={`Text of ${part.label.toLowerCase()}`} className={styles.text}>
              <div className={styles.textHead}>
                <span>
                  <span className={styles.partName}>{part.label}</span>{' '}
                  <span className={styles.small}>
                    {sizeOf(part)} · {part.suggestions.length} suggestions
                  </span>
                </span>
                <span className={styles.small}>{decidedLine(part)}</span>
              </div>
              <div className={styles.paragraphs}>
                {paragraphs.map((paragraph, index) => (
                  <MarkedText
                    key={index}
                    paragraph={paragraph}
                    selectedId={selectedId}
                    onSelect={onSelect}
                    decisions
                  />
                ))}
                {unplaced > 0 && <p className={styles.note}>{unplacedLine(unplaced)}</p>}
              </div>
            </section>
            <Surface size="small" className={styles.side}>
              <Section
                label="Selected suggestion"
                title="Selected suggestion"
                caption={selected && [part.label, paragraphName(part, selected)].filter(Boolean).join(', ')}
                captionTone="plain"
              >
                {selected && (
                  <>
                    <SuggestionFacts
                      suggestion={selected}
                      last={['Made by', maker ? stepLabel(maker) : 'Not recorded']}
                    />
                    <Button appearance="primary" className={styles.open} onClick={onOpenSuggestion}>
                      See why it was suggested
                    </Button>
                  </>
                )}
                <p className={styles.hint}>{PICK_HINT}</p>
              </Section>
            </Surface>
          </div>
          <MarkedLegend />
        </div>
      )}
    </div>
  )
}
