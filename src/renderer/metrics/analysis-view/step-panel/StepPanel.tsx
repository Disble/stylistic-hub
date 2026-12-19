import { Tab, TabList, mergeClasses } from '@fluentui/react-components'
import { Warning16Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { StatusMark } from '../../explore-view/status-mark'
import { NO_PART, NO_SUGGESTIONS, NO_TEXT, TABS, WHERE, useStyles } from './step-panel.constants'
import { blocksOf, cardOf, fieldsOf, noteOf } from './step-panel.helpers'
import type { StepPanelProps, StepTab } from './step-panel.types'

/**
 * The selected step as the mockup's right-hand card shows it: its name and where it ran, and tabs for its details,
 * what it received, what it returned and the suggestions it produced. The tab stays open while the author picks
 * other steps, so two steps can be compared on the same tab.
 */
export function StepPanel({ step, steps }: StepPanelProps) {
  const styles = useStyles()
  const [tab, setTab] = useState<StepTab>('details')
  const { span } = step
  const where = `${span.part === null ? NO_PART : `Part ${span.part + 1}`} · ${WHERE[span.kind]}`
  const note = noteOf(step)
  const blocks = tab === 'input' || tab === 'output' ? blocksOf(step, tab, steps) : []

  return (
    <section aria-label="Selected step" className={styles.section}>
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
          <div key={block.title} className={styles.block}>
            <div className={styles.blockHead}>
              <span className={styles.blockTitle}>{block.title}</span>
              <span>{block.size}</span>
            </div>
            <pre
              className={mergeClasses(styles.text, tab === 'input' ? styles.inputText : styles.outputText)}
            >
              {block.text}
            </pre>
          </div>
        ))}
        {(tab === 'input' || tab === 'output') && blocks.length === 0 && (
          <p className={styles.none}>{NO_TEXT[tab]}</p>
        )}
        {tab === 'suggestions' &&
          (step.suggestions.length === 0 ? (
            <p className={styles.none}>{NO_SUGGESTIONS[span.kind]}</p>
          ) : (
            <ul className={styles.cards}>
              {step.suggestions.map(cardOf).map((card) => (
                <li key={card.id} className={styles.suggestion}>
                  <div className={styles.suggestionHead}>
                    <span className={styles.kind}>{card.kind}</span>
                    <span className={styles.state}>
                      <StatusMark {...card.state} />
                    </span>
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
          ))}
      </div>
    </section>
  )
}
