import { Button, MessageBar, MessageBarBody, Tab, TabList } from '@fluentui/react-components'
import { useMemo, useState } from 'react'
import { useCopy } from '../../ui/copy-button'
import { CanvasCardView } from '../canvas-card'
import type { CardContext } from '../canvas-card'
import { StepCanvas } from '../canvas-screen'
import { PlannedTests } from '../planned-tests'
import { NO_TESTS, TABS, WAITING_FOR_AGENT, useStyles } from './tests-step.constants'
import { agentMessage, stepEntriesOf } from './tests-step.helpers'
import type { StepView, TestsStepProps } from './tests-step.types'

/**
 * The tests step: two views of the same tests and the agent's cards, the list (the one it opens on) and the canvas,
 * chosen with the tab strip. The list holds every test in its planned order and every card in the order it was kept;
 * the canvas holds the cards at their stored places and a display-only card for every test with none. While the
 * experiment just started with no tests and no cards, the list holds the message to copy for the agent.
 */
export function TestsStep({
  tests,
  cards,
  name,
  waiting,
  starting,
  view,
  onView,
  onChoose,
  onComment,
  cardError,
  onOpenPart
}: TestsStepProps) {
  const styles = useStyles()
  const message = agentMessage(name)
  const { copied, copy } = useCopy(message)
  const [commenting, setCommenting] = useState<string>()
  const entries = useMemo(() => stepEntriesOf(tests, cards ?? []), [tests, cards])
  const shownCards = entries.flatMap((entry) => (entry.kind === 'card' ? [entry.card] : []))
  const context: CardContext = { tests, starting, onChoose, onComment }
  const notice = cardError ?? starting.error
  const select = (cardId: string, open: boolean) => setCommenting(open ? cardId : undefined)
  return (
    <>
      {notice && (
        <MessageBar intent="error">
          <MessageBarBody>{notice}</MessageBarBody>
        </MessageBar>
      )}
      <TabList
        className={styles.tabs}
        selectedValue={view}
        onTabSelect={(_event, data) => onView(data.value as StepView)}
      >
        {TABS.map(([value, title]) => (
          <Tab key={value} value={value}>
            {title}
          </Tab>
        ))}
      </TabList>
      {view === 'list' ? (
        <div className={styles.view}>
          {tests.length === 0 &&
            (waiting ? (
              <div className={styles.agent}>
                <p className={styles.waiting}>{WAITING_FOR_AGENT.title}</p>
                <p className={styles.quiet}>{WAITING_FOR_AGENT.text}</p>
                <code className={styles.message}>{message}</code>
                <div>
                  <Button appearance="primary" onClick={() => void copy()}>
                    {copied ? WAITING_FOR_AGENT.copied : WAITING_FOR_AGENT.copy}
                  </Button>
                </div>
              </div>
            ) : (
              <p className={styles.quiet}>{NO_TESTS}</p>
            ))}
          {tests.length > 0 && <PlannedTests tests={tests} starting={starting} onOpenPart={onOpenPart} />}
          {shownCards.map((card) => (
            <CanvasCardView
              key={card.id}
              card={card}
              context={context}
              layout="list"
              selected={commenting === card.id}
              onSelect={(open) => select(card.id, open)}
            />
          ))}
        </div>
      ) : cards === undefined ? null : (
        <StepCanvas tests={tests} cards={cards} context={context} commenting={commenting} onSelect={select} />
      )}
    </>
  )
}
