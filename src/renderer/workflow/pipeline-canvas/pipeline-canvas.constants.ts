import { makeStyles, tokens } from '@fluentui/react-components'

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

/** Griffel classes: the dotted canvas fills its column and fits the drawing inside itself. */
export const useStyles = makeStyles({
  canvas: {
    flex: '999 1 560px',
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: tokens.colorNeutralBackground3,
    backgroundImage: `radial-gradient(${tokens.colorNeutralStroke1} 1px, transparent 1px)`,
    backgroundSize: '20px 20px'
  },
  banner: { flex: '0 0 auto', display: 'flex', padding: '24px 28px 0' },
  // Scrolls only when the drawing is at its smallest readable scale and still does not fit.
  stage: { flex: '1 1 auto', minWidth: 0, minHeight: 0, overflow: 'auto', display: 'flex' },
  // Auto margins center it and, unlike centering by alignment, leave its start reachable when it scrolls.
  frame: { flex: '0 0 auto', margin: 'auto', overflow: 'hidden' },
  drawing: {
    boxSizing: 'border-box',
    width: 'max-content',
    transformOrigin: '0 0',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px 28px 28px'
  },
  // The row and what hangs under it share one width, so the learning box ends under the last card.
  flow: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    alignSelf: 'flex-start'
  },
  row: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    alignItems: 'stretch'
  },
  rowItem: { display: 'flex', alignItems: 'center' },
  arrow: { flex: '0 0 28px' },
  // The anchor the learning connector leaves from: the bottom middle of the row's last card.
  source: { display: 'flex', anchorName: '--row-output' },
  // On request on the left, learning on the right, their bottoms level.
  lower: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '24px' },
  learning: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    marginLeft: 'auto',
    anchorName: '--learning-box'
  },
  // Spans from the last card of the row to the learning box, whichever heights the groups take.
  connector: {
    position: 'absolute',
    top: 'anchor(--row-output bottom)',
    bottom: 'anchor(--learning-box top)',
    left: 'anchor(--row-output center)',
    transform: 'translateX(-50%)',
    display: 'flex',
    justifyContent: 'center'
  },
  connectorArrow: { display: 'block' },
  // Wraps at the width of the rest instead of widening the drawing.
  below: {
    width: 0,
    minWidth: '100%',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: '24px'
  }
})
