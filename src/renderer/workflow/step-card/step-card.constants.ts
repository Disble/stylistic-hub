import { makeStyles, tokens } from '@fluentui/react-components'

/** Said on a card while the step has no model to run with. */
export const NO_MODEL = 'No model yet'

/** The footer of a step with options. */
export const ADJUST = 'Adjust'

/** The footer of a step the hub handles. */
export const HANDLED = 'Handled for you'

/** The badge of an AI step that cannot run until a provider is signed in. */
export const NEEDS_SIGN_IN = 'Needs sign-in'

/** A card's width, which the canvas also uses to put an arrow under the middle of a card. */
export const CARD_WIDTH = '160px'

/** Griffel classes: the sizes, colors and spacing of the approved mockup's `.card`. */
export const useStyles = makeStyles({
  card: {
    position: 'relative',
    boxSizing: 'border-box',
    width: CARD_WIDTH,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '8px',
    padding: '14px',
    textAlign: 'left',
    cursor: 'pointer',
    font: 'inherit',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: '8px',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.06)',
    // The focus ring is a dark outline; the selection ring below is a brand box shadow, so the two differ.
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px'
    }
  },
  fixed: { backgroundColor: tokens.colorNeutralBackground2 },
  selected: { boxShadow: `0 0 0 2px ${tokens.colorBrandStroke1}` },
  top: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  tile: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  neutralTile: { backgroundColor: tokens.colorNeutralStroke3, color: tokens.colorNeutralForeground2 },
  blueTile: { backgroundColor: '#ebf3fc', color: tokens.colorBrandForeground1 },
  warmTile: { backgroundColor: '#fbeedd', color: '#8a4b08' },
  badge: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    padding: '2px 8px',
    borderRadius: '10px',
    backgroundColor: '#fdf6f3',
    color: '#8a3707'
  },
  title: { fontWeight: tokens.fontWeightSemibold, lineHeight: '18px' },
  text: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  model: { fontWeight: tokens.fontWeightSemibold, color: tokens.colorNeutralForeground1 },
  done: { backgroundColor: '#f1faf1', color: '#0e700e' },
  working: { backgroundColor: '#ebf3fc', color: tokens.colorBrandForeground1 },
  waiting: { backgroundColor: '#f3f2f1', color: tokens.colorNeutralForeground2 },
  // The working card breathes a brand halo (the approved mockup's Glow): only its opacity moves, and it holds
  // still at 0.8 when the system asks for less motion. It sits over the selection ring without replacing it.
  glow: {
    position: 'absolute',
    inset: '-1px',
    borderRadius: '8px',
    pointerEvents: 'none',
    boxShadow: '0 0 0 4px rgba(15, 108, 189, 0.2), 0 0 24px 8px rgba(15, 108, 189, 0.42)',
    animationName: { from: { opacity: 0.2 }, to: { opacity: 1 } },
    animationDuration: '1.2s',
    animationTimingFunction: 'cubic-bezier(0.37, 0, 0.63, 1)',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none', opacity: 0.8 }
  },
  noModel: { color: '#8a3707' },
  footer: {
    marginTop: 'auto',
    display: 'inline-flex',
    alignItems: 'center',
    fontSize: tokens.fontSizeBase200
  },
  handled: { gap: '4px', color: tokens.colorNeutralForeground2 },
  adjust: { gap: '2px', fontWeight: tokens.fontWeightSemibold, color: tokens.colorBrandForeground1 }
})
