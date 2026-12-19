import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the sentence in the place of the chart. */
export const useStyles = makeStyles({
  empty: {
    margin: 0,
    padding: '48px 0',
    textAlign: 'center',
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300
  }
})
