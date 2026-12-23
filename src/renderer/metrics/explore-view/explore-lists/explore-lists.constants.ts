import type { ColumnSample, ExploreList } from './explore-lists.types'

/** The lists in the order of the Show switch, with what each is called, what its search covers, and its table. */
export const LISTS: {
  value: ExploreList
  label: string
  /** What the search box says; absent when the hub cannot search this list. */
  search?: string
  /** Names the table for assistive technology. */
  table: string
  /** The column the rows are sorted by when the author has not picked another. */
  sorted: string
  columns: ColumnSample[]
}[] = [
  {
    value: 'analyses',
    label: 'Analyses',
    search: 'Search in the text of the parts',
    table: 'Analyses',
    sorted: 'started',
    columns: [
      ['started', 'Started', '13%'],
      ['status', 'Status', '14%'],
      ['document', 'Document', '13%'],
      ['parts', 'Parts', '6%', 'right'],
      ['calls', 'Model calls', '9%', 'right'],
      ['tokens', 'Tokens', '8%', 'right'],
      ['cost', 'Cost', '7%', 'right'],
      ['suggested', 'Suggested', '8%', 'right'],
      ['accepted', 'Accepted', '8%', 'right'],
      ['rejected', 'Rejected', '7%', 'right'],
      ['duration', 'Duration', '7%', 'right']
    ]
  },
  {
    value: 'requests',
    label: 'Model calls',
    search: 'Search in what the model received or returned',
    table: 'Model calls',
    sorted: 'started',
    columns: [
      ['started', 'Started', '13%', 'sortable'],
      ['document', 'Document', '18%'],
      ['text', 'Text received', '29%', 'clip'],
      ['duration', 'Duration', '10%', 'right', 'sortable'],
      ['tokens', 'Tokens', '8%', 'right'],
      ['cost', 'Cost', '7%', 'right'],
      ['suggested', 'Suggested', '8%', 'right'],
      ['rejected', 'Rejected', '7%', 'right']
    ]
  },
  {
    value: 'suggestions',
    label: 'Suggestions',
    search: 'Search in the original text, the replacement or the reason',
    table: 'Suggestions',
    sorted: 'suggested',
    columns: [
      ['suggested', 'Suggested', '13%'],
      ['case', 'Case', '11%'],
      ['change', 'Change', '34%'],
      ['decision', 'Decision', '11%'],
      ['step', 'Step', '14%'],
      ['document', 'Document', '17%']
    ]
  }
]

/** What a date column says for what the hub kept from before the record, which has no time. */
export const BEFORE_RECORD = 'Before the record'

/** What a figure says where the record has nothing to count. */
export const NO_FIGURE = '–'

/** The words for the status of an analysis, with the mark each gets; a status the hub no longer knows is a dash. */
export const STATUSES = {
  completed: { text: 'Completed', tone: 'success', round: true },
  running: { text: 'Running', tone: 'brand', round: false },
  partial: { text: 'Partly completed', tone: 'warning', round: false },
  failed: { text: 'Failed', tone: 'danger', round: false },
  canceled: { text: 'Canceled', tone: 'neutral', round: false }
} as const

/** The words and marks for what the author did with a suggestion; `none` is a suggestion not decided yet. */
export const DECISIONS = {
  accept: { text: 'Accepted', tone: 'success', round: true },
  reject: { text: 'Rejected', tone: 'danger', round: false },
  none: { text: 'Pending', tone: 'neutral', round: true }
} as const
