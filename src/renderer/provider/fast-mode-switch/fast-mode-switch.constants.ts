import { makeStyles, tokens } from '@fluentui/react-components'

/** The switch's label. */
export const FAST_MODE_LABEL = 'Fast mode'

/** The line under the switch when the current model has a fast tier. */
export const FAST_MODE_SUPPORTED =
  'Turning it on makes answers faster, but the provider charges about double for them.'

/** The line under the switch when the current model has none. */
export const FAST_MODE_UNSUPPORTED = 'The current model has no fast mode.'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  // Fluent's Text is inline even as a <p>: block keeps the hint under the switch instead of beside it.
  hint: { display: 'block', margin: 0, color: tokens.colorNeutralForeground2 }
})
