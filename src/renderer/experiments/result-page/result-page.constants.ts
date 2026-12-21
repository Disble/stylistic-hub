import { columnsOf } from '../../metrics/explore-view/explore-table'
import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../../datasets/recorded-parts'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Said when the test cannot be shown: it has no numbers until it is done. */
export const NOT_DONE = 'This test has no result yet. Its numbers appear here once it is done.'

/** Said when a finished test of one recorded step kept no answer. */
export const SPAN_MISSING = 'The record kept no answer of this recorded step.'

/** Said under the two answers of a test of one recorded step: the author compares them, with no verdict or score. */
export const SPAN_NO_VERDICT =
  'No verdict or score is drawn here: the two answers are side by side for you to compare.'

/** The tabs of one part's result, in order. */
export const TABS = [
  ['result', 'Result'],
  ['text', 'Text'],
  ['step', 'Step detail']
] as const

/** What a test can never tell, said once under every result, as the mockups say it. */
export const CANNOT_TELL = [
  [
    'Small worsening.',
    "One accepted suggestion more or less looks the same as the model's normal variation."
  ],
  ['Whether new suggestions are good.', 'They are counted and listed, not judged.'],
  ['The effect on other parts or documents.', 'Only the parts of this test were run.'],
  [
    'Whether the change is what removed the failure.',
    'This was one run and the model varies: the failure can come back on another run, and it can also disappear with no change at all.'
  ]
] as const

/** What each row of the counts says it counted. */
export const MOVED_ROWS = {
  lost: ['Accepted and lost', 'Suggestions you accepted that are no longer made.'],
  back: ['Rejected and back', 'Suggestions you rejected that are made again.'],
  same: ['Same replacement', 'Of the accepted suggestions still made, how many propose the same words.'],
  total: ['Total', 'Everything proposed on this part, without the watched suggestion.'],
  added: ['New', 'Suggestions you have never seen. Listed below, without a grade.'],
  cost: ['Cost', 'What the model requests of this test cost.']
} as const

/** The columns of the counts of one part: what was counted, the number and how it reads. */
export const MOVED_COLUMNS = columnsOf([
  ['what', 'What was counted', '46%'],
  ['now', 'Now', '30%'],
  ['reading', 'Reading', '24%']
])

/** The columns of the table of a test that replayed several parts. */
export const WHOLE_COLUMNS = columnsOf([
  ['part', 'Part', '14%'],
  ['lost', 'Accepted and lost', '20%'],
  ['reading', 'Reading', '20%'],
  ['back', 'Rejected and back', '18%'],
  ['total', 'Total', '20%'],
  ['new', 'New', '8%', 'right']
])

/** The three readings of a loss, as the legend under the counts explains them. */
export const LEGEND = [
  ['normal', 'Within normal', 'what an unchanged flow can lose'],
  ['doubtful', 'Doubtful', 'somewhat more'],
  ['worse', 'Clear worsening', 'twice the normal loss or more']
] as const

/** What the Step detail tab says of a step, by where it ran. */
export const STEP_STATES = {
  reused: 'Reused',
  ran: 'Ran',
  changed: 'Ran: prompt changed',
  only: 'Test only',
  none: 'Not run'
} as const

/** The facts of a step's two sides that the Step detail tab keeps, in the order the mockup lists them. */
export const STEP_FACTS = [
  'Model',
  'Prompt version',
  'Input tokens',
  'Output tokens',
  'Cost',
  'Duration',
  'Suggestions'
]

/** The most characters of a step's answer the Step detail tab prints. */
export const OUTPUT_LIMIT = 1500

/** Griffel classes the result screens share: their body, cards, tables and the verdict. */
export const useStyles = makeStyles({
  tabs: { padding: '0 32px', borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  body: { display: 'flex', flexDirection: 'column', rowGap: '20px', padding: '24px 32px 36px' },
  notices: { padding: '16px 32px 0' },
  line: { margin: 0, color: tokens.colorNeutralForeground2 },
  missing: { margin: 0, color: tokens.colorNeutralForeground3, fontStyle: 'italic' },
  heading: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  small: { margin: 0, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 },
  verdict: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '16px',
    padding: '20px 24px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`
  },
  good: {
    backgroundColor: tokens.colorPaletteGreenBackground1,
    border: `1px solid ${tokens.colorPaletteGreenBorder1}`
  },
  doubtful: {
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
    border: `1px solid ${tokens.colorPaletteMarigoldBorder1}`
  },
  bad: {
    backgroundColor: tokens.colorPaletteRedBackground1,
    border: `1px solid ${tokens.colorPaletteRedBorder1}`
  },
  plain: { backgroundColor: tokens.colorNeutralBackground2 },
  verdictHead: {
    display: 'flex',
    alignItems: 'center',
    columnGap: '14px',
    fontSize: tokens.fontSizeBase600,
    lineHeight: tokens.lineHeightBase600,
    fontWeight: tokens.fontWeightRegular
  },
  verdictIcon: { flexShrink: 0, fontSize: '32px', display: 'flex' },
  quote: {
    padding: '10px 14px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    lineHeight: '28px'
  },
  quoteLabel: {
    display: 'block',
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  tiles: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' },
  tile: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '2px',
    padding: '10px 14px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  tileValue: {
    display: 'flex',
    alignItems: 'center',
    columnGap: '8px',
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  legend: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '16px', rowGap: '8px' },
  legendItem: { display: 'inline-flex', alignItems: 'center', columnGap: '8px' },
  list: {
    display: 'flex',
    flexDirection: 'column',
    margin: 0,
    padding: 0,
    listStyle: 'none',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2
  },
  listItem: {
    padding: '14px 20px',
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    ':not(:first-child)': { borderTop: `1px solid ${tokens.colorNeutralStroke2}` }
  },
  warning: {
    display: 'flex',
    alignItems: 'center',
    columnGap: '10px',
    padding: '10px 14px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorPaletteRedBorder1}`,
    backgroundColor: tokens.colorPaletteRedBackground1,
    fontWeight: tokens.fontWeightSemibold
  },
  cannot: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '8px',
    padding: '16px 20px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2
  },
  bullets: { margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', rowGap: '6px' },
  panes: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2
  },
  pane: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  paneRight: { borderLeft: `1px solid ${tokens.colorNeutralStroke2}` },
  paneHead: {
    padding: '12px 20px',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    backgroundColor: tokens.colorNeutralBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  paneName: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1
  },
  paneText: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '14px',
    padding: '20px 24px',
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    lineHeight: '28px'
  },
  steps: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' },
  stepButton: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    rowGap: '2px',
    padding: '10px 14px',
    textAlign: 'left',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: tokens.fontSizeBase300,
    color: tokens.colorNeutralForeground1,
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  stepOn: { border: `1px solid ${tokens.colorBrandStroke1}`, backgroundColor: tokens.colorBrandBackground2 },
  // The values of a step's facts sit against the right edge, as the mockup sets them.
  facts: { '& dd': { textAlign: 'right' } },
  sides: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' },
  output: {
    margin: 0,
    padding: '12px 14px',
    maxHeight: '280px',
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200
  }
})
