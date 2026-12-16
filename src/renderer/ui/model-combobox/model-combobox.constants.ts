import { makeStyles, tokens } from '@fluentui/react-components'

/** Heading of the group of suggested models. */
export const SUGGESTED_LABEL = 'Suggested for this step'

/** Message while no model matches the typed text. */
export const NO_MATCH = 'No models match'

/** Prefix that keeps a suggested option's value apart from the same model in its provider group. */
export const SUGGESTED_PREFIX = 'suggested:'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  field: { minWidth: '280px' },
  empty: { color: tokens.colorNeutralForeground3 }
})
