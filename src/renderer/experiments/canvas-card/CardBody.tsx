import { BuiltBody } from './BuiltBody'
import { ChooseOneBody } from './ChooseOneBody'
import { ConclusionBody } from './ConclusionBody'
import { ProgressBody } from './ProgressBody'
import { ReplayPlanBody } from './ReplayPlanBody'
import { RequirementsBody } from './RequirementsBody'
import { ResultBody } from './ResultBody'
import { TextBeforeNowBody } from './TextBeforeNowBody'
import { WithTest } from './WithTest'
import type { CardBodyProps } from './canvas-card.types'

/** What a card draws, by its kind. A card that shows a test draws it from the stored test. */
export function CardBody({ card, context }: CardBodyProps) {
  const { tests, starting } = context
  switch (card.kind) {
    case 'requirements':
      return <RequirementsBody card={card} context={context} />
    case 'replay_plan':
      return (
        <WithTest tests={tests} id={card.data.testId}>
          {(test) => <ReplayPlanBody test={test} starting={starting} />}
        </WithTest>
      )
    case 'progress':
      return (
        <WithTest tests={tests} id={card.data.testId}>
          {(test) => <ProgressBody test={test} />}
        </WithTest>
      )
    case 'result':
      return (
        <WithTest tests={tests} id={card.data.testId}>
          {(test) => <ResultBody test={test} />}
        </WithTest>
      )
    case 'text_before_now':
      return (
        <WithTest tests={tests} id={card.data.testId}>
          {(test) => <TextBeforeNowBody test={test} data={card.data} />}
        </WithTest>
      )
    case 'choose_one':
      return <ChooseOneBody card={card} context={context} />
    case 'built':
      return <BuiltBody card={card} context={context} />
    case 'conclusion':
      return <ConclusionBody card={card} context={context} />
  }
}
