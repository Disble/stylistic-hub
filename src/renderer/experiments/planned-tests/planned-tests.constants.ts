import { makeStyles, tokens } from '@fluentui/react-components'

/** Said of a test that changes no prompt. */
export const NO_CHANGE = 'No change: it runs the hub as it is'

/** Said beside a change whose text the record does not hold, in place of its lines. */
export const NOT_PLACED = '· where it goes is not recorded'

/** The recorded texts of a step a change can be in, as the author reads them. */
export const TEXT_NAMES = { system: 'System text', prompt: 'Prompt' }

/** Numbers as words, as far as a sentence says them. */
export const COUNT_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten'
]

/** The heading of what the agent expects of a test. */
export const EXPECTS = 'Your agent expects'

/** Said when the agent planned a test without saying what it expects. */
export const NO_EXPECTS = 'Your agent did not say what it expects.'

/** The link to the whole recorded text of a change. */
export const WHOLE_PROMPT = 'See the whole prompt'

/** Said beside the way to the canvas under the planned tests. */
export const CANVAS_NOTE = "Your agent's own cards, if it places any, are on the canvas."

/** Griffel classes: a planned test as mockup 6d draws it, its changes and the lines of each. */
export const useStyles = makeStyles({
  list: { display: 'flex', flexDirection: 'column', rowGap: '16px' },
  card: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '18px',
    padding: '16px 20px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '16px'
  },
  side: { display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '10px', rowGap: '6px' },
  actions: {
    display: 'inline-flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: '12px',
    rowGap: '6px'
  },
  name: { fontWeight: tokens.fontWeightSemibold },
  quiet: { color: tokens.colorNeutralForeground2 },
  intro: { display: 'flex', flexDirection: 'column', rowGap: '6px' },
  group: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '12px',
    paddingLeft: '12px',
    borderLeft: `3px solid ${tokens.colorBrandStroke2}`
  },
  groupTitle: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold,
    textTransform: 'uppercase',
    letterSpacing: '.04em'
  },
  code: { fontFamily: tokens.fontFamilyMonospace, fontSize: tokens.fontSizeBase200, textTransform: 'none' },
  change: { display: 'flex', flexDirection: 'column', rowGap: '6px' },
  changeHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', columnGap: '12px' },
  whole: { fontSize: tokens.fontSizeBase200, whiteSpace: 'nowrap' },
  lines: {
    margin: 0,
    padding: 0,
    listStyleType: 'none',
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: '13px',
    lineHeight: '20px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    overflow: 'hidden'
  },
  line: { padding: '2px 10px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  context: { color: tokens.colorNeutralForeground3, backgroundColor: tokens.colorNeutralBackground2 },
  removed: { color: tokens.colorPaletteRedForeground1, backgroundColor: tokens.colorPaletteRedBackground1 },
  added: { color: tokens.colorPaletteGreenForeground1, backgroundColor: tokens.colorPaletteGreenBackground1 },
  expectsTitle: {
    marginBottom: '6px',
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold
  },
  missing: { color: tokens.colorNeutralForeground3, fontStyle: 'italic' },
  canvas: { display: 'flex', alignItems: 'center', columnGap: '12px' },
  dialog: { maxWidth: '880px', width: 'calc(100vw - 64px)' },
  wholeText: { maxHeight: '60vh', overflowY: 'auto' }
})
