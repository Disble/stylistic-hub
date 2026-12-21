import { Button } from '@fluentui/react-components'
import { useState } from 'react'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { TextBlock } from '../../metrics/analysis-view'
import { useCopy } from '../../ui/copy-button'
import { CardHeading, DatasetCard } from '../dataset-card'
import { DatasetHeader } from '../dataset-header'
import { MarkedText } from '../marked-text'
import { stepLabel } from '../recorded-parts'
import { SuggestionFacts } from '../suggestion-facts'
import {
  AGENT_DESCRIPTION,
  COPIED_REFERENCE,
  COPY_REFERENCE,
  DESCRIPTION,
  NO_REASON,
  useStyles
} from './suggestion-page.constants'
import { blocksFor, contextOf, stepOf } from './suggestion-page.helpers'
import { ProducedCard } from './ProducedCard'
import { StartExperimentDialog } from '../start-experiment-dialog'
import { START } from '../start-experiment-dialog/start-experiment-dialog.constants'
import type { SuggestionPageProps } from './suggestion-page.types'

/**
 * The detail of a suggestion: what it changes and the author's decision, the step that produced it with its model and
 * cost, and what that step received and answered exactly as recorded. The author copies its reference for an agent,
 * or starts an experiment from it in the hub.
 */
export function SuggestionPage({
  opened,
  from,
  part,
  suggestion,
  steps,
  onBack,
  onOpenAnalysis,
  onStartExperiment
}: SuggestionPageProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const [naming, setNaming] = useState(false)
  const reference = `${suggestion.id} · ${part.label.toLowerCase()}`
  const { copied, copy } = useCopy(suggestion.id)
  const step = stepOf(steps, part, suggestion)
  const key = step?.span.step ?? ''

  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: from, onOpen: onBack },
          { label: `${opened.title}, ${opened.day}`, onOpen: onOpenAnalysis },
          { label: `Suggestion in ${part.label.toLowerCase()}` }
        ]}
        title="Why it was suggested"
        description={onStartExperiment ? DESCRIPTION : AGENT_DESCRIPTION}
        action={
          <div className={styles.action}>
            <span className={styles.buttons}>
              <Button
                appearance={onStartExperiment ? 'secondary' : 'primary'}
                className={onStartExperiment ? styles.copy : styles.copyAlone}
                onClick={() => void copy()}
              >
                {copied ? COPIED_REFERENCE : COPY_REFERENCE}
              </Button>
              {onStartExperiment && (
                <Button appearance="primary" className={styles.copy} onClick={() => setNaming(true)}>
                  {START}
                </Button>
              )}
            </span>
            <span className={styles.reference}>
              Reference <code className={styles.code}>{reference}</code>
            </span>
          </div>
        }
      />
      {naming && onStartExperiment && (
        <StartExperimentDialog
          opened={opened}
          part={part}
          suggestion={suggestion}
          onCancel={() => setNaming(false)}
          onStarted={(experimentId) => {
            setNaming(false)
            onStartExperiment(experimentId)
          }}
        />
      )}
      <div className={styles.body}>
        <div className={styles.left}>
          <DatasetCard label="Suggestion" title="The suggestion" note={reference}>
            <div className={styles.context}>
              <MarkedText paragraph={contextOf(suggestion)} selectedId={suggestion.id} decisions={false} />
            </div>
            <SuggestionFacts
              suggestion={suggestion}
              last={['Reason the model gave', suggestion.reason ?? NO_REASON]}
            />
          </DatasetCard>
          <ProducedCard step={step} part={part} />
        </div>
        {step && (
          <DatasetCard
            label="Step input and output"
            title={`What ${stepLabel(key)} received`}
            subtitle={`Exactly as recorded on ${opened.day}`}
            className={styles.right}
          >
            <div className={styles.blocks}>
              {blocksFor(step, steps, 'input').map((block) => (
                <TextBlock key={block.title} {...block} className={styles.block} />
              ))}
            </div>
            <div className={styles.answered}>
              <CardHeading
                title={`What ${stepLabel(key)} answered`}
                subtitle={`${step.suggestions.length} ${step.suggestions.length === 1 ? 'suggestion' : 'suggestions'}`}
              />
            </div>
            <div className={styles.blocks}>
              {blocksFor(step, steps, 'output').map((block) => (
                <TextBlock key={block.title} {...block} className={styles.block} />
              ))}
            </div>
          </DatasetCard>
        )}
      </div>
    </div>
  )
}
