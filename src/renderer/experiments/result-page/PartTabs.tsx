import { ViewTabs } from '../../ui/view-tabs'
import { TABS, useStyles } from './result-page.constants'
import type { PartTabsProps } from './result-page.types'
import { ResultTab } from './ResultTab'
import { StepDetailTab } from './StepDetailTab'
import { TextTab } from './TextTab'

/** The three readings of one part of a test, and the one the author is on. */
export function PartTabs({ view, result, tab, onTab }: PartTabsProps) {
  const styles = useStyles()
  return (
    <>
      <ViewTabs className={styles.tabs} tabs={TABS} selected={tab} onSelect={onTab} />
      {tab === 'result' && <ResultTab view={view} result={result} />}
      {tab === 'text' && <TextTab view={view} result={result} />}
      {tab === 'step' && <StepDetailTab view={view} result={result} />}
    </>
  )
}
