import { makeStyles, tokens } from '@fluentui/react-components'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Where the breadcrumb leads back to. */
export const LIST_CRUMB = 'Experiments'

/** Said under the results while the experiment is open: what the step will hold. */
export const RESULTS_PENDING =
  'Filled when you finish the experiment: what was kept, each requirement with its result and every test with its numbers.'

/** Said under the results once the experiment is closed: the hub keeps no conclusion yet, only the tests. */
export const RESULTS_CLOSED = 'Closed. Its tests and what each one spent are in step 2.'

/** Griffel classes: the steps under the band, and the meta line in it. */
export const useStyles = makeStyles({
  steps: { display: 'flex', flexDirection: 'column', padding: '28px 32px 36px' },
  meta: { display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '10px', rowGap: '6px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 },
  notices: { padding: '16px 32px 0' }
})
