import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** What the empty canvas says: the agent's cards are what fills it. */
export const EMPTY_TITLE = 'Your agent shows its work here.'

/** What the empty canvas says under its title. */
export const EMPTY_TEXT = 'Ask it for a test in its own window. Its cards appear on this canvas.'

/** Said in the band under the title when there is something to move around. */
export const HOW_TO_MOVE = 'Each test is a row of cards; drag to move around, scroll to zoom.'

/** How far above the first card of a test's row its label sits, in canvas pixels. */
export const ROW_LABEL_GAP = 38

/** Griffel classes: the empty canvas's message and the notices over the surface. */
export const useStyles = makeStyles({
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
  notices: { padding: '12px 32px 0' },
  actions: { display: 'flex', columnGap: '8px' },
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
