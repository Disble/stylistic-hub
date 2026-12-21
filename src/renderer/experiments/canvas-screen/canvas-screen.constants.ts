import { makeStyles, tokens } from '@fluentui/react-components'

/** What the empty canvas says: the agent's cards are what fills it. */
export const EMPTY_TITLE = 'Your agent shows its work here.'

/** What the empty canvas says under its title. */
export const EMPTY_TEXT = 'Ask it for a test in its own window. Its cards appear on this canvas.'

/** Said in the band under the title when there is something to move around. */
export const HOW_TO_MOVE = 'Each test is a row of cards; drag to move around, scroll to zoom.'

/** How far above the first card of a test's row its label sits, in canvas pixels. */
export const ROW_LABEL_GAP = 38

/** The width of the display-only card of a test the agent placed no card for. */
export const FALLBACK_WIDTH = 290

/** The nominal height of that card, for fitting the view and stacking the cards. */
export const FALLBACK_HEIGHT = 160

/** The space around the display-only cards of the tests with no agent card, and between them. */
export const FALLBACK_GAP = 24

/** Griffel classes: the frame the embedded canvas fills, the empty canvas's message, the hint and the row labels. */
export const useStyles = makeStyles({
  canvas: {
    display: 'flex',
    flexDirection: 'column',
    // A share of the window with a floor and a ceiling, so the embedded surface never collapses to its content height.
    minHeight: 'clamp(320px, 55vh, 640px)',
    minWidth: 0
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    rowGap: '8px',
    textAlign: 'center'
  },
  emptyIcon: { color: tokens.colorNeutralForeground3 },
  emptyTitle: { fontSize: tokens.fontSizeBase500, fontWeight: tokens.fontWeightSemibold },
  emptyText: { fontSize: tokens.fontSizeBase300, color: tokens.colorNeutralForeground2 },
  hint: { margin: '0 0 12px', color: tokens.colorNeutralForeground2 },
  rowLabel: {
    position: 'absolute',
    whiteSpace: 'nowrap',
    padding: '3px 10px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    fontSize: '16px',
    lineHeight: '22px',
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1
  }
})
