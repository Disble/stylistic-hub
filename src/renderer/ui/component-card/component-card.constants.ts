import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  card: { height: '100%', boxSizing: 'border-box' },
  cardTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' },
  identity: { display: 'flex', flexDirection: 'column', gap: '2px' },
  cardTitle: { margin: 0, fontSize: tokens.fontSizeBase300, fontWeight: tokens.fontWeightSemibold },
  caption: { color: tokens.colorNeutralForeground2 },
  // The foot of the card, under a line: the same height in every card of a row.
  cardActions: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: '14px',
    borderTop: `1px solid ${tokens.colorNeutralStroke3}`
  }
})
