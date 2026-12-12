import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  options: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '12px',
    alignItems: 'stretch'
  },
  privacy: { margin: 0, color: tokens.colorNeutralForeground2 }
})
