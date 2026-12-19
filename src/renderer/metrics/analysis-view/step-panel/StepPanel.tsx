import { Tab, TabList } from '@fluentui/react-components'
import { Warning16Regular } from '@fluentui/react-icons'
import { useRef, useState } from 'react'
import { StatusMark } from '../../explore-view/status-mark'
import { FindBox } from './find-box'
import {
  INSTRUCTIONS_STEP,
  NO_PART,
  NO_SUGGESTIONS,
  NO_TEXT,
  PASSED_NOTE,
  TABS,
  WHERE,
  useStyles
} from './step-panel.constants'
import { blocksOf, cardsOf, fieldsOf, noteOf, panelMinHeight, withEstimates } from './step-panel.helpers'
import type { StepPanelProps, StepTab } from './step-panel.types'
import { TextBlock } from './text-block'
import { useFind } from './use-find'
import { useTokenCounter } from './use-token-counter'

/**
 * The selected step as the mockup's right-hand card shows it: its name and where it ran, and tabs for its details,
 * what it received, what it returned and the suggestions it produced. The tab stays open while the author picks
 * other steps, so two steps can be compared on the same tab. Ctrl+F searches the text blocks of the open tab.
 */
export function StepPanel({ step, steps }: StepPanelProps) {
  const styles = useStyles()
  const [tab, setTab] = useState<StepTab>('details')
  const counter = useTokenCounter()
  const { span } = step
  const where = `${span.part === null ? NO_PART : `Part ${span.part + 1}`} · ${WHERE[span.kind]}`
  const note = noteOf(step)
  const blocks = tab === 'input' || tab === 'output' ? withEstimates(blocksOf(step, tab, steps), counter) : []
  const cards = tab === 'suggestions' ? cardsOf(step) : []
  const content = useRef<HTMLDivElement>(null)
  const find = useFind(content)

  return (
    <section
      aria-label="Selected step"
      className={styles.section}
      style={{ minHeight: panelMinHeight(blocks.length) || undefined }}
    >
      <div>
        <h2 className={styles.title}>{step.title}</h2>
        <span className={styles.where}>{where}</span>
      </div>
      <div className={styles.card}>
        <TabList
          className={styles.tabs}
          selectedValue={tab}
          onTabSelect={(_event, data) => setTab(data.value as StepTab)}
        >
          {TABS.map(([value, title]) => (
            <Tab key={value} value={value} className={styles.tab}>
              {title}
            </Tab>
          ))}
        </TabList>
        {find.open && <FindBox find={find} />}
        <div ref={content} role="tabpanel" className={styles.content}>
          {tab === 'details' && (
            <>
              {note && (
                <div className={styles.note}>
                  <Warning16Regular className={styles.noteIcon} />
                  <span>{note}</span>
                </div>
              )}
              <dl className={styles.fields}>
                {fieldsOf(step).map(([label, value]) => (
                  <div key={label} className={styles.pair}>
                    <dt className={styles.label}>{label}</dt>
                    <dd className={styles.value}>{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {blocks.map((block) => (
            <TextBlock key={block.title} {...block} />
          ))}
          {(tab === 'input' || tab === 'output') && blocks.length === 0 && (
            <p className={styles.none}>{NO_TEXT[tab]}</p>
          )}
          {tab === 'suggestions' && (
            <>
              {span.step === INSTRUCTIONS_STEP && cards.length > 0 && (
                <p className={styles.none}>{PASSED_NOTE}</p>
              )}
              {cards.length === 0 ? (
                <p className={styles.none}>{NO_SUGGESTIONS[span.kind]}</p>
              ) : (
                <ul className={styles.cards}>
                  {cards.map((card) => (
                    <li key={card.id} className={styles.suggestion}>
                      <div className={styles.suggestionHead}>
                        <span className={styles.kind}>{card.kind}</span>
                        {card.state && (
                          <span className={styles.state}>
                            <StatusMark {...card.state} />
                          </span>
                        )}
                      </div>
                      {card.from !== undefined && (
                        <div>
                          <span className={styles.from}>{card.from}</span> →{' '}
                          <span className={styles.to}>{card.to}</span>
                        </div>
                      )}
                      {card.why && <div className={styles.why}>{card.why}</div>}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}
