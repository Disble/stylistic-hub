import { rowName } from '../../metrics/metrics-breakdown'
import { DatasetCard } from '../dataset-card'
import { FactList, Strong, type FactListProps } from '../fact-list'
import { shareOf } from '../recorded-parts'
import { NOT_RECORDED, NO_STEP } from './suggestion-page.constants'
import { costLine, producedHeading, tokensLine } from './suggestion-page.helpers'
import type { ProducedCardProps } from './suggestion-page.types'

/** The step that produced a suggestion: for a model step its model, prompt version, tokens and cost. */
export function ProducedCard({ step, part }: ProducedCardProps) {
  if (!step)
    return (
      <DatasetCard label="Producing step" title="Produced by">
        <p>{NO_STEP}</p>
      </DatasetCard>
    )
  const key = step.span.step ?? ''
  const { title, subtitle } = producedHeading(key)
  const cost = costLine(step)
  const facts: FactListProps['facts'] = [['Suggestions, this part', shareOf(part, key)]]
  if (step.span.kind === 'model') {
    const { model, promptVersion } = step.span
    facts.unshift(
      ['Model', <Strong>{model ?? NOT_RECORDED}</Strong>],
      [
        'Prompt version',
        <Strong>{promptVersion ? rowName('promptVersion', promptVersion, null, key) : NOT_RECORDED}</Strong>
      ],
      ['Tokens', tokensLine(step)],
      ...(cost ? ([['Cost, this part', cost]] as FactListProps['facts']) : [])
    )
  }

  return (
    <DatasetCard label="Producing step" title={title} subtitle={subtitle}>
      <FactList gap={8} facts={facts} />
    </DatasetCard>
  )
}
