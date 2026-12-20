import { makeStyles, tokens } from '@fluentui/react-components'

/** The miniature's size in pixels, and the space kept around the cards in it. */
export const PREVIEW = { w: 456, h: 236, padding: 8 } as const

/** Said on the empty miniature, while the canvas holds no card. */
export const NO_CARDS = 'No cards yet'

/** Griffel classes: the dotted surface in small, a card as a rectangle with a few lines in it. */
export const useStyles = makeStyles({
  surface: {
    position: 'relative',
    flex: '0 0 auto',
    boxSizing: 'border-box',
    width: `${PREVIEW.w}px`,
    height: `${PREVIEW.h}px`,
    overflow: 'hidden',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    backgroundImage: `radial-gradient(${tokens.colorNeutralStroke1} 1px, transparent 1px)`,
    backgroundSize: '10px 10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  empty: {
    padding: '2px 8px',
    backgroundColor: tokens.colorNeutralBackground2,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  card: {
    position: 'absolute',
    boxSizing: 'border-box',
    padding: '4px',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '3px',
    overflow: 'hidden',
    borderRadius: '2px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  links: { position: 'absolute', inset: 0, width: '100%', height: '100%' },
  link: { stroke: tokens.colorNeutralForeground3, strokeWidth: 1 },
  line: { height: '3px', borderRadius: '1px', backgroundColor: tokens.colorNeutralStroke2 },
  title: { width: '55%', backgroundColor: tokens.colorNeutralForeground3 }
})
