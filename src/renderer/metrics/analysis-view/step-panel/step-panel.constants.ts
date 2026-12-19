import { makeStyles, tokens } from '@fluentui/react-components'
import type { StepTab } from './step-panel.types'

/** The tabs of the panel, in order, with their titles. */
export const TABS: [StepTab, string][] = [
  ['details', 'Details'],
  ['input', 'Input'],
  ['output', 'Output'],
  ['suggestions', 'Suggestions']
]

/** What the tab of a block says when the step recorded none. */
export const NO_TEXT = { input: 'This step recorded no input.', output: 'This step recorded no output.' }

/** What the Suggestions tab says when the step produced none, for a model call and for a step on this computer. */
export const NO_SUGGESTIONS = {
  model: 'This call produced no suggestions.',
  local: 'Suggestions come from the model calls; this step produced none.'
}

/** What a step says about where it ran, after its part. */
export const WHERE = { model: 'model call', local: 'runs on this computer, no model call' }

/** How the Fast tier line words a step whose request failed at the fast tier and was sent again without it, and the note that says so. */
export const FAST_TIER_FALLBACK = 'failed, sent again without it'

/** The note over the details of that step. */
export const FAST_TIER_NOTE = 'The first request failed on the fast tier and was sent again without it.'

/** What the part of a step with no part is called. */
export const NO_PART = 'Outside the parts'

/** Griffel classes: the selected step's title and the card with its tabs and what each shows. */
export const useStyles = makeStyles({
  section: { flex: '2 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', rowGap: '12px' },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  where: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  card: {
    padding: '4px 20px 16px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2,
    display: 'flex',
    flexDirection: 'column',
    rowGap: '12px'
  },
  tabs: { columnGap: 0, borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  tab: { fontSize: tokens.fontSizeBase300 },
  note: {
    display: 'flex',
    columnGap: '8px',
    padding: '8px 12px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorStatusWarningBackground1,
    border: `1px solid ${tokens.colorStatusWarningBorder1}`,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  noteIcon: { flex: '0 0 16px', color: tokens.colorStatusWarningForeground1 },
  fields: { margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '8px 16px' },
  pair: { display: 'contents' },
  label: { color: tokens.colorNeutralForeground2 },
  value: {
    margin: 0,
    minWidth: 0,
    overflowWrap: 'anywhere',
    textAlign: 'right',
    fontVariantNumeric: 'tabular-nums'
  },
  block: { display: 'flex', flexDirection: 'column', rowGap: '6px' },
  blockHead: {
    display: 'flex',
    justifyContent: 'space-between',
    columnGap: '8px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  blockTitle: { fontWeight: tokens.fontWeightSemibold, color: tokens.colorNeutralForeground1 },
  text: {
    margin: 0,
    padding: '10px 12px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: '18px',
    boxSizing: 'content-box',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    overflow: 'auto'
  },
  inputText: { maxHeight: '190px' },
  outputText: { maxHeight: '380px' },
  cards: {
    margin: 0,
    padding: 0,
    listStyle: 'none',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '12px'
  },
  suggestion: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '4px',
    paddingBottom: '12px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`
  },
  suggestionHead: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: '8px'
  },
  kind: {
    height: '20px',
    padding: '0 6px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: tokens.fontSizeBase200,
    lineHeight: '18px'
  },
  state: { fontSize: tokens.fontSizeBase200, lineHeight: tokens.lineHeightBase200 },
  from: { textDecorationLine: 'line-through', color: tokens.colorNeutralForeground2 },
  to: { fontWeight: tokens.fontWeightSemibold },
  why: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  none: { margin: 0, color: tokens.colorNeutralForeground2 }
})
