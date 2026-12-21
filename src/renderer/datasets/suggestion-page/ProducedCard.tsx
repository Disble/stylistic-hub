import { Text } from '@fluentui/react-components'
import { rowName } from '../../metrics/metrics-breakdown'
import { Details, Section, Surface, type Detail } from '../../ui/layout'
import { shareOf } from '../recorded-parts'
import { NOT_RECORDED, NO_STEP } from './suggestion-page.constants'
import { costLine, producedHeading, tokensLine } from './suggestion-page.helpers'
import type { ProducedCardProps } from './suggestion-page.types'

/** The step that produced a suggestion: for a model step its model, prompt version, tokens and cost. */
export function ProducedCard({ step, part }: ProducedCardProps) {
  if (!step)
    return (
      <Surface size="small">
        <Section label="Producing step" title="Produced by">
          <p>{NO_STEP}</p>
        </Section>
      </Surface>
    )
  const key = step.span.step ?? ''
  const { title, subtitle } = producedHeading(key)
  const cost = costLine(step)
  const facts: Detail[] = [{ term: 'Suggestions, this part', value: shareOf(part, key) }]
  if (step.span.kind === 'model') {
    const { model, promptVersion } = step.span
    facts.unshift(
      { term: 'Model', value: <Text weight="semibold">{model ?? NOT_RECORDED}</Text> },
      {
        term: 'Prompt version',
        value: (
          <Text weight="semibold">
            {promptVersion ? rowName('promptVersion', promptVersion, null, key) : NOT_RECORDED}
          </Text>
        )
      },
      { term: 'Tokens', value: tokensLine(step) },
      ...(cost ? [{ term: 'Cost, this part', value: cost }] : [])
    )
  }

  return (
    <Surface size="small">
      <Section label="Producing step" title={title} caption={subtitle} captionTone="plain">
        <Details size="medium" gap={8} tabular items={facts} />
      </Section>
    </Surface>
  )
}
