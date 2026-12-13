import { makeStyles, tokens } from '@fluentui/react-components'
import { CARD_WIDTH } from '../step-card/step-card.constants'

/** The groups of the connected row, in the order an analysis runs them. */
export const ROW_GROUPS = ['input', 'analysis', 'output'] as const

/** Label of the box around the analysis steps. */
export const ANALYSIS_LABEL = 'ANALYSIS'

/** What the analysis box says about itself. */
export const ANALYSIS_CAPTION = 'The main part: where your suggestions come from.'

/** Label of the box of the steps that learn in the background. */
export const LEARNING_LABEL = 'LEARNING'

/** What the learning box says about itself. */
export const LEARNING_CAPTION = 'In the background. You never wait for it.'

/** Label of the box of the steps that run only when asked. */
export const ON_REQUEST_LABEL = 'ON REQUEST'

/** What the on-request box says about itself. */
export const ON_REQUEST_CAPTION = 'Not part of an analysis. Only when you ask.'

/** Names the connected row for assistive technology. */
export const ROW_LABEL = 'Workflow steps, in order'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  canvas: {
    flex: '999 1 560px',
    minWidth: 0,
    overflowX: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px 28px 28px',
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground3,
    backgroundImage: `radial-gradient(${tokens.colorNeutralStroke1} 1px, transparent 1px)`,
    backgroundSize: '20px 20px'
  },
  row: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    alignItems: 'stretch',
    alignSelf: 'flex-start'
  },
  rowItem: { display: 'flex', alignItems: 'center' },
  arrow: { flex: '0 0 28px' },
  below: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '24px' },
  // The row and the learning box share their right edge, so the arrow down leaves the row's last card.
  flow: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', alignSelf: 'flex-start' },
  source: { display: 'flex', flexDirection: 'column', alignSelf: 'stretch' },
  spacer: { flex: '1 1 0' },
  // The dashed line from the bottom of the last card to the bottom of the row, under the card's middle.
  tail: {
    flex: '1 1 0',
    alignSelf: 'flex-end',
    width: CARD_WIDTH,
    display: 'flex',
    justifyContent: 'center'
  },
  tailLine: { borderLeft: `1.5px dashed ${tokens.colorNeutralStroke1}` },
  learning: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end' },
  landing: { width: CARD_WIDTH, display: 'flex', justifyContent: 'center' }
})
