import { makeStyles, tokens } from '@fluentui/react-components'

/** Where the text goes when the step has no model. */
export const STAYS_HERE = 'Your text stays on this computer.'

/** Where the text goes when the step runs a model of the local model server. */
export const LOCAL_MODEL_STAYS_HERE = 'Your text stays on this computer: this model runs here.'

/** Where the text will go when no model exists yet. */
export const GOES_TO_PROVIDER = 'Your text will go to the provider you sign in to.'

/** The question a fixed step answers. */
export const WHY_FIXED = "Why can't I change this?"

/** The answer: the step is the same for everybody. */
export const WHY_FIXED_ANSWER =
  'Stylistic handles this step for you so every analysis works the same way and your document stays safe.'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  // As the mockup's closing line of the panel: a rule over it, the shield, and 13px text.
  flow: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    paddingTop: '12px',
    borderTop: `1px solid ${tokens.colorNeutralStroke3}`,
    fontSize: '13px',
    lineHeight: '18px',
    color: tokens.colorNeutralForeground2
  },
  why: { margin: 0, fontSize: '13px', lineHeight: '18px', color: tokens.colorNeutralForeground2 },
  question: { fontWeight: tokens.fontWeightSemibold }
})
