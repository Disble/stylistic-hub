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

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  card: {
    boxSizing: 'border-box',
    width: CARD_WIDTH,
    minHeight: '132px',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '8px',
    padding: '14px',
    textAlign: 'left',
    cursor: 'pointer',
    font: 'inherit',
    color: tokens.colorNeutralForeground1,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    ':hover': { border: `1px solid ${tokens.colorNeutralStroke1Hover}` },
    // The focus ring is a dark outline; the selection ring below is a brand box shadow, so the two differ.
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px'
    }
  },
  fixed: { backgroundColor: tokens.colorNeutralBackground2 },
  selected: {
    border: `1px solid ${tokens.colorBrandStroke1}`,
    boxShadow: `0 0 0 2px ${tokens.colorBrandStroke1}`
  },
  title: { fontWeight: tokens.fontWeightSemibold, lineHeight: tokens.lineHeightBase300 },
  text: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  footer: {
    marginTop: 'auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2
  },
  adjust: { fontWeight: tokens.fontWeightSemibold, color: tokens.colorBrandForeground1 }
})
