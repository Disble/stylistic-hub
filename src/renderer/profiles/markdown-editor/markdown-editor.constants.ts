import { makeStyles, tokens } from '@fluentui/react-components'

/** Where the document's pixel dimensions come from: the profile card of the design. */
const LIVE_WIDTH = '720px'
/** The source view is wider than the card: it carries a gutter and monospaced lines. */
const SOURCE_WIDTH = '820px'

/** How far below the top of the editor, in px, the line that counts as "at the top" is. */
export const SPY_OFFSET = 24

/** How long, in ms, after a section is picked the scroll position is not read back as the user's. */
export const REVEAL_QUIET_MS = 600

/** Space kept between the "Ask Pi" action and the selection, in px. */
export const ACTION_GAP = 8

/** Griffel classes of the editor. */
export const useStyles = makeStyles({
  card: {
    position: 'relative',
    flexGrow: 1,
    minHeight: 0,
    minWidth: 0,
    display: 'flex',
    width: '100%',
    maxWidth: LIVE_WIDTH,
    margin: '0 auto'
  },
  wide: { maxWidth: SOURCE_WIDTH },
  frame: {
    flexGrow: 1,
    minHeight: 0,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden'
  },
  host: {
    flexGrow: 1,
    minHeight: 0,
    minWidth: 0,
    display: 'flex',
    '& .cm-editor': { flexGrow: 1, minWidth: 0, height: '100%' },
    '& .cm-scroller': { overflow: 'auto' }
  },
  note: {
    margin: '32px 48px 24px',
    padding: '12px 14px',
    backgroundColor: tokens.colorNeutralBackground3,
    borderRadius: tokens.borderRadiusLarge,
    color: tokens.colorNeutralForeground2
  },
  withNote: { '--cm-pad-top': '0px' }
})

/** The 1px frame of the line being edited, drawn outside the line as an outline would be. */
export const FRAME = {
  content: '""',
  position: 'absolute',
  inset: '-1px',
  border: '1px solid #0f6cbd',
  borderRadius: '5px',
  pointerEvents: 'none'
}
