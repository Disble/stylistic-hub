import { makeStyles, tokens } from '@fluentui/react-components'
import { DECISIONS, type ExploreList } from '../explore-lists'
import type { ChipsQuery, FilterChoice, FilterField, OptionField } from './explore-filters.types'

/** What each field is called and how it reads between the field and its value. */
export const FIELDS: Record<FilterField, { label: string; op: string }> = {
  period: { label: 'Period', op: 'is' },
  document: { label: 'Document', op: 'is' },
  step: { label: 'Step', op: 'is' },
  model: { label: 'Model', op: 'is' },
  promptVersion: { label: 'Prompt version', op: 'is' },
  case: { label: 'Case', op: 'is' },
  category: { label: 'Category', op: 'is' },
  severity: { label: 'Severity', op: 'is' },
  decision: { label: 'Decision', op: 'is' },
  duration: { label: 'Duration', op: 'over' },
  rejected: { label: 'Rejected suggestions', op: 'at least' },
  analysis: { label: 'Analysis', op: 'is' }
}

/**
 * The fields each list can be filtered by, in the order its mockup lists them: the ones its mockup shows, and Model on the model calls, where a row of
 * the model breakdown lands. A field is offered only where the hub can apply it to that list.
 */
export const LIST_FIELDS: Record<ExploreList, FilterField[]> = {
  analyses: ['period', 'document', 'analysis'],
  requests: ['step', 'model', 'promptVersion', 'duration', 'rejected', 'period', 'document', 'analysis'],
  suggestions: ['case', 'category', 'severity', 'decision', 'period', 'document', 'analysis']
}

/** The cases a suggestion declares, as a filter's values. */
export const CASES = ['error', 'mejora', 'variante']

/** The categories a suggestion can have, as a filter's values: stored as they are, with no label of their own. */
export const CATEGORIES = ['ortografia', 'gramatica', 'puntuacion', 'tipografia', 'lexico', 'estilo']

/** The severities a suggestion can have, as a filter's values. */
export const SEVERITIES = ['high', 'medium', 'low']

/** The fields whose values come from a breakdown of the record. */
export const OPTION_FIELDS: OptionField[] = ['document', 'step', 'model', 'promptVersion']

/** The periods a filter can be set to; the value is the name `periodRange` knows. */
export const PERIOD_CHOICES: FilterChoice[] = [
  { value: '7 days', label: 'Last 7 days' },
  { value: '30 days', label: 'Last 30 days' },
  { value: 'All', label: 'All time' },
  { value: 'Custom', label: 'Custom' }
]

/** What the author did with a suggestion, as a filter's values. */
export const DECISION_CHOICES: FilterChoice[] = (['accept', 'reject', 'none'] as const).map((value) => ({
  value,
  label: DECISIONS[value].text
}))

/** The analyses an Analysis filter can keep: only the newest of each document. */
export const ANALYSIS_CHOICES: FilterChoice[] = [{ value: 'latest', label: 'Latest' }]

/** The fields whose value is a whole number the author types. */
export const NUMBER_FIELDS: FilterField[] = ['duration', 'rejected']

/** What the number field of each says it counts, beside its label. */
export const NUMBER_UNITS: Partial<Record<FilterField, string>> = {
  duration: 'Seconds',
  rejected: 'Suggestions'
}

/** How a chip of a field is written into the query; a field with none is sent under its own name. */
export const QUERY_FIELDS: Partial<Record<FilterField, (query: ChipsQuery, value: string) => void>> = {
  document: (query, value) => void (query.documentKey = value),
  case: (query, value) => void (query.case = value as ChipsQuery['case']),
  decision: (query, value) => void (query.decision = value as ChipsQuery['decision']),
  analysis: (query, value) => void (query.analysis = value as ChipsQuery['analysis']),
  // A duration is typed in seconds and asked in milliseconds.
  duration: (query, value) => void (query.minDurationMs = Number(value) * 1000),
  rejected: (query, value) => void (query.minRejected = Number(value))
}

/** Griffel classes: the chips and the Add filter button of the Explore mockup, and the form Add filter opens. */
export const useStyles = makeStyles({
  row: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' },
  chip: {
    display: 'flex',
    alignItems: 'center',
    height: '28px',
    overflow: 'hidden',
    fontSize: '13px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorBrandStroke2}`,
    backgroundColor: tokens.colorBrandBackground2
  },
  field: { padding: '0 6px 0 8px' },
  op: {
    padding: '0 6px',
    height: '28px',
    lineHeight: '26px',
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground2,
    borderLeft: `1px solid ${tokens.colorBrandStroke2}`,
    borderRight: `1px solid ${tokens.colorBrandStroke2}`
  },
  value: { padding: '0 4px 0 6px', fontWeight: tokens.fontWeightSemibold },
  remove: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '26px',
    padding: 0,
    border: 0,
    background: 'transparent',
    color: tokens.colorBrandForeground1,
    cursor: 'pointer'
  },
  add: {
    height: '28px',
    minWidth: 'unset',
    padding: '0 10px',
    columnGap: '6px',
    fontSize: '13px',
    fontWeight: tokens.fontWeightRegular,
    // The mockup's dashed border is a grey between Fluent's strokes and its secondary text.
    border: '1px dashed #8a8886',
    // The mockup's plus is 10px wide, with 6px before the text; Fluent's icon slot is 20px.
    '& .fui-Button__icon': { width: '10px', height: '10px', fontSize: '10px', margin: 0 }
  },
  form: { display: 'flex', flexDirection: 'column', rowGap: '12px', width: '240px' },
  actions: { display: 'flex', justifyContent: 'flex-end' }
})
