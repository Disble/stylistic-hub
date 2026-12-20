import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the line under the text that says what its marks mean. */
export const useStyles = makeStyles({
  legend: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px 24px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  legendPills: { display: 'inline-flex', columnGap: '8px' }
})
