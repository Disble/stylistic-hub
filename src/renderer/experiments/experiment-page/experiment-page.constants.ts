import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Where the breadcrumb leads back to. */
export const LIST_CRUMB = 'Experiments'

/** Said under the results while the experiment is open: what the step will hold. */
export const RESULTS_PENDING =
  'Filled when you finish the session on the canvas: what was kept, each requirement with its result and every test with its numbers.'

/** Said under the results of a closed experiment whose canvas holds no Conclusion card. */
export const RESULTS_CLOSED = 'Closed. Nothing is recorded as kept: your agent placed no Conclusion card.'

/** Griffel classes: the steps under the band, and the meta line in it. */
export const useStyles = makeStyles({
  steps: { display: 'flex', flexDirection: 'column', padding: '28px 32px 36px' },
  meta: { display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '10px', rowGap: '6px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 },
  kept: {
    margin: 0,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  buttons: { display: 'flex', columnGap: '8px', marginTop: '12px' },
  notices: { padding: '16px 32px 0' }
})
