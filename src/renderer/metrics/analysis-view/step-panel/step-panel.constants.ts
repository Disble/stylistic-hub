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

/** The step whose answer holds suggestions of its own, which are passed to the correction and never reach the author. */
export const INSTRUCTIONS_STEP = 'instructions'

/** The line over the suggestions of the instructions step. */
export const PASSED_NOTE = 'Passed to the correction; never shown to the author.'

/** The least height of a block of text in pixels, header included; a window too short for them makes the page scroll. */
export const BLOCK_MIN_HEIGHT = 150

/** What the panel needs besides its blocks, in pixels: the title, the tabs and the card's padding. */
export const PANEL_CHROME = 150

/** The space between two blocks, in pixels. */
export const BLOCK_GAP = 12

/** The card's side padding, in pixels; the tab panel's scroll reaches over it to the card's edges. */
const CARD_PADDING_X = 20

/** The card's bottom padding, in pixels; the tab panel's scroll reaches over it to the card's bottom. */
const CARD_PADDING_BOTTOM = 16

/** A Windows Chromium scroll bar's width, in pixels (measured in Electron's engine: 15). */
const SCROLLBAR_WIDTH = 15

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
  section: {
    flex: '2 1 380px',
    minWidth: 0,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '12px'
  },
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
    flex: '1 1 auto',
    minHeight: 0,
    padding: `4px ${CARD_PADDING_X}px ${CARD_PADDING_BOTTOM}px`,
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
  none: { margin: 0, color: tokens.colorNeutralForeground2 },
  content: {
    flex: '1 1 auto',
    minHeight: 0,
    overflowY: 'auto',
    // The scroll runs to the card's edges and keeps a scroll bar's room on both sides, scrolling or not: the bar
    // sits at the card's edge, inside its padding, and the text keeps the same margin on both sides, in line
    // with the tabs.
    margin: `0 -${CARD_PADDING_X}px -${CARD_PADDING_BOTTOM}px`,
    padding: `0 ${CARD_PADDING_X - SCROLLBAR_WIDTH}px ${CARD_PADDING_BOTTOM}px`,
    scrollbarGutter: 'stable both-edges',
    display: 'flex',
    flexDirection: 'column',
    rowGap: `${BLOCK_GAP}px`
  }
})
