import { Tab, TabList } from '@fluentui/react-components'
import { TABS, useStyles } from './result-page.constants'
import type { PartTabsProps, TabKey } from './result-page.types'
import { ResultTab } from './ResultTab'
import { StepDetailTab } from './StepDetailTab'
import { TextTab } from './TextTab'

/** The three readings of one part of a test, and the one the author is on. */
export function PartTabs({ view, result, tab, onTab }: PartTabsProps) {
  const styles = useStyles()
  return (
    <>
      <TabList
        className={styles.tabs}
        selectedValue={tab}
        onTabSelect={(_event, data) => onTab(data.value as TabKey)}
      >
        {TABS.map(([value, title]) => (
          <Tab key={value} value={value}>
            {title}
          </Tab>
        ))}
      </TabList>
      {tab === 'result' && <ResultTab view={view} result={result} />}
      {tab === 'text' && <TextTab view={view} result={result} />}
      {tab === 'step' && <StepDetailTab view={view} result={result} />}
    </>
  )
}
