import { makeStyles, tokens } from '@fluentui/react-components'

/** Titles the block of the step's model. */
export const LABEL = 'Model'

/** Opens the picker of the step's own model. */
export const CHANGE = 'Change for this step'

/** Names the picker of the step's own model. */
export const PICK_LABEL = 'Model for this step only'

/** Shown in the picker while it is empty. */
export const PICK_PLACEHOLDER = 'Search your models'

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
  control: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    paddingTop: '16px',
    borderTop: `1px solid ${tokens.colorNeutralStroke3}`
  },
  label: { fontWeight: tokens.fontWeightSemibold },
  // As in the approved mockup: the button stays on the right and the owner line wraps beside it.
  current: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  who: { flex: '1 1 auto', minWidth: 0 },
  line: { display: 'block' },
  muted: {
    display: 'block',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  change: { flex: '0 0 auto', minWidth: 0, padding: '0 12px', fontWeight: tokens.fontWeightRegular },
  reset: { alignSelf: 'flex-start' },
  edit: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '12px',
    borderRadius: '6px',
    backgroundColor: tokens.colorNeutralBackground3,
    // The picker asks for 280px at least; in the box it takes the width there is.
    '& .fui-Field': { minWidth: 0 },
    '& .fui-Combobox': { minWidth: 0, width: '100%', boxSizing: 'border-box' }
  }
})
