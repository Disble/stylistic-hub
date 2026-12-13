import { makeStyles, tokens } from '@fluentui/react-components'

/** Opens the picker of the step's own model. */
export const CHANGE = 'Change for this step'

/** Closes it. */
export const DONE = 'Done'

/** Goes back to the model of every step. */
export const USE_SAME = 'Use the same model as every step'

/** Said when no model exists to choose. */
export const SIGN_IN = 'Sign in to a provider to choose a model.'

/** Said in place of a model name when none exists. */
export const NO_MODEL = 'No model yet'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  control: { display: 'flex', flexDirection: 'column', gap: '8px' },
  muted: { margin: 0, color: tokens.colorNeutralForeground2 },
  actions: { display: 'flex', flexWrap: 'wrap', gap: '8px' }
})
