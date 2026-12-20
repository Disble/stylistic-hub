import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** What the empty canvas says: the agent's cards are what fills it. */
export const EMPTY_TITLE = 'Your agent shows its work here.'

/** What the empty canvas says under its title. */
export const EMPTY_TEXT = 'Ask it for a test in its own window. Its cards appear on this canvas.'

/** Said in the band under the title when there is something to move around. */
export const HOW_TO_MOVE = 'Drag to move around, scroll to zoom.'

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
  emptyTitle: { fontSize: tokens.fontSizeBase400, fontWeight: tokens.fontWeightSemibold },
  emptyText: { color: tokens.colorNeutralForeground2 },
  notices: { padding: '12px 32px 0' }
})
