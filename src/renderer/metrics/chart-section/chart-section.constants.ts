import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the title and totals on the left, the Tokens/Cost switch on the right, the chart under them. */
export const useStyles = makeStyles({
  section: { display: 'flex', flexDirection: 'column', rowGap: '12px' },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: '8px'
  },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold
  },
  caption: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  group: { display: 'flex' },
  button: { minWidth: 'unset', height: '24px', padding: '0 10px', fontSize: tokens.fontSizeBase200 },
  first: { borderTopRightRadius: 0, borderBottomRightRadius: 0 },
  last: { borderTopLeftRadius: 0, borderBottomLeftRadius: 0, marginLeft: '-1px' }
})
