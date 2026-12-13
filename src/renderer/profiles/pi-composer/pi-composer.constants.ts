import { makeStyles, tokens } from '@fluentui/react-components'
import type { ImageAccess } from '../use-image-draft'

/** The most lines the message box grows to before it scrolls. */
const MAX_LINES = 8

/** The height of a line of the message, in px. */
const LINE_HEIGHT = 20

/** The height the box stops growing at: its lines and the padding above and below them. */
export const MAX_HEIGHT = MAX_LINES * LINE_HEIGHT + 12

/** Attaching is off until the composer is told otherwise. */
export const NO_IMAGES: ImageAccess = { allowed: false, reason: 'Pi cannot read images right now.' }

/** Griffel classes of the composer. */
export const useStyles = makeStyles({
  composer: {
    margin: '0 14px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusXLarge,
    padding: '6px 6px 6px 12px',
    ':focus-within': { border: `1px solid ${tokens.colorBrandStroke1}` }
  },
  dragging: {
    border: `1px dashed ${tokens.colorBrandStroke1}`,
    backgroundColor: tokens.colorBrandBackground2
  },

  row: { display: 'flex', alignItems: 'flex-end', gap: '8px' },
  quote: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '6px',
    padding: '6px 4px 6px 10px',
    borderLeft: `2px solid ${tokens.colorBrandStroke1}`,
    borderRadius: '0 4px 4px 0',
    backgroundColor: tokens.colorNeutralBackground3
  },
  quoted: {
    flex: 1,
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2,
    display: '-webkit-box',
    '-webkit-line-clamp': '3',
    '-webkit-box-orient': 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere'
  },
  remove: { minWidth: 0, flexShrink: 0 },
  message: {
    flex: 1,
    minWidth: 0,
    boxSizing: 'border-box',
    margin: 0,
    padding: '7px 2px 5px',
    border: 0,
    outline: 'none',
    resize: 'none',
    backgroundColor: 'transparent',
    color: tokens.colorNeutralForeground1,
    font: `${tokens.fontSizeBase300} ${tokens.fontFamilyBase}`,
    lineHeight: `${LINE_HEIGHT}px`,
    '::placeholder': { color: '#757575' }
  },
  send: { minWidth: 0, flexShrink: 0 }
})
