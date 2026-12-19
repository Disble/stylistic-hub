import { makeStyles, tokens } from '@fluentui/react-components'
import type { Dimension } from '../use-metrics'
import type { SortKey } from './metrics-breakdown.types'

/** What a row shows where it has no figure. */
const DASH = '–'

/** A figure that is a dash, with no change under it. */
export const NOTHING = { value: DASH, change: '' }

/** How many characters of a document's key name its row, as the hub does not keep titles yet. */
export const DOCUMENT_KEY_LENGTH = 8

/** The dimension tabs, Document first as the one the screen opens on. */
export const DIMENSIONS: { value: Dimension; label: string }[] = [
  { value: 'document', label: 'Document' },
  { value: 'step', label: 'Step' },
  { value: 'model', label: 'Model' },
  { value: 'promptVersion', label: 'Prompt version' },
  { value: 'case', label: 'Case' },
  { value: 'category', label: 'Category' },
  { value: 'severity', label: 'Severity' }
]

/** The cases a suggestion declares, in the words the screens use. */
export const CASE_NAMES: Record<string, string> = {
  error: 'Error',
  mejora: 'Improvement',
  variante: 'Variant'
}

/** The sortable columns, in the mockup's order, with their share of the table's width (the name column takes 41.4%). */
export const COLUMNS: { key: SortKey; label: string; width: string }[] = [
  { key: 'calls', label: 'Model calls', width: '12.2%' },
  { key: 'tokens', label: 'Tokens', width: '11%' },
  { key: 'cost', label: 'Cost', width: '11%' },
  { key: 'suggestions', label: 'Suggestions', width: '12.2%' },
  { key: 'accepted', label: 'Accepted', width: '12.2%' }
]

/** How a step table's note starts; the count of suggestions still pending ends it. */
export const STEP_NOTE = 'Accepted is the share of decided suggestions you accepted'

/** The note under the table for each dimension but step, whose note counts what is pending. */
export const NOTES: Record<Exclude<Dimension, 'step'>, string> = {
  model: 'A call that is sent again on another tier counts once for each request the provider answered.',
  document: 'A document the hub has no title for is shown by the start of its key.',
  promptVersion:
    'A prompt gets a new version whenever its text changes, so two versions can be compared on real use.',
  case: 'One model call returns suggestions of several cases, so calls, tokens and cost cannot be split this way.',
  category:
    'One model call returns suggestions of several categories, so calls, tokens and cost cannot be split this way.',
  severity:
    'One model call returns suggestions of several severities, so calls, tokens and cost cannot be split this way.'
}

/** Griffel classes: the card, the dimension tabs and the table of the mockup. */
export const useStyles = makeStyles({
  section: { display: 'flex', flexDirection: 'column', rowGap: '12px' },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  caption: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    padding: '4px 20px 8px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2
  },
  tabs: { borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  // The mockup's tab is its text between 10px of padding; Fluent adds 2px more on each side.
  tab: {
    padding: '12px 10px 10px',
    minHeight: 'unset',
    '& .fui-Tab__content': { padding: 0 }
  },
  scroll: { overflowX: 'auto' },
  table: { minWidth: '940px', fontVariantNumeric: 'tabular-nums' },
  row: { minHeight: 'unset', borderBottom: `1px solid ${tokens.colorNeutralStroke3}` },
  headRow: { minHeight: 'unset', borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  cell: {
    height: 'auto',
    boxSizing: 'border-box',
    padding: '9px 8px',
    verticalAlign: 'top',
    textAlign: 'right'
  },
  nameCell: {
    width: '41.4%',
    height: 'auto',
    boxSizing: 'border-box',
    textAlign: 'left',
    verticalAlign: 'top',
    padding: '9px 8px 9px 0'
  },
  // Fluent wraps a header's content in a box 32px tall; the mockup's header is as tall as its text.
  headBox: { minHeight: 'unset', height: 'auto', padding: 0, justifyContent: 'flex-end' },
  headBoxName: { justifyContent: 'flex-start' },
  lastCell: { paddingRight: 0 },
  headCell: {
    height: 'auto',
    boxSizing: 'border-box',
    padding: '12px 8px',
    textAlign: 'right',
    fontWeight: tokens.fontWeightRegular
  },
  headName: { width: '41.4%', height: 'auto', boxSizing: 'border-box', textAlign: 'left', paddingLeft: 0 },
  sort: {
    border: 0,
    background: 'transparent',
    padding: 0,
    font: 'inherit',
    color: 'inherit',
    cursor: 'pointer',
    ':hover': { color: tokens.colorBrandForeground1 }
  },
  sorted: { fontWeight: tokens.fontWeightSemibold },
  change: {
    display: 'block',
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  footnote: {
    margin: 0,
    padding: '10px 0 6px',
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  }
})
