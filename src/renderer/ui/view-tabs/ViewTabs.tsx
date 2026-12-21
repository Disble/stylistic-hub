import { Tab, TabList } from '@fluentui/react-components'
import type { ViewTabsProps } from './view-tabs.types'

/** The shared tab strip of Fluent's TabList and Tab, with the selected value and the labels the screen gives it. */
export function ViewTabs<T extends string>({ tabs, selected, onSelect, className }: ViewTabsProps<T>) {
  return (
    <TabList
      className={className}
      selectedValue={selected}
      onTabSelect={(_event, data) => onSelect(data.value as T)}
    >
      {tabs.map(([value, title]) => (
        <Tab key={value} value={value}>
          {title}
        </Tab>
      ))}
    </TabList>
  )
}
