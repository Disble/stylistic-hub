import { makeStyles, tokens } from '@fluentui/react-components'

/** The suggestions under the hint: the label on the chip and the request it sends. */
export const SUGGESTIONS = [
  {
    label: 'Find contradictions',
    request: 'Find contradictions between the rules of this profile and resolve them.'
  },
  {
    label: 'Explain a rule',
    request: 'Explain the rules that are hard to understand, adding a short reason to each.'
  },
  { label: 'Merge similar rules', request: 'Merge the rules that say the same thing into one.' }
]

/** Griffel classes of the idle panel. */
export const useStyles = makeStyles({
  hint: { margin: 0, color: tokens.colorNeutralForeground2 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  chip: {
    height: '28px',
    minWidth: 0,
    padding: '0 10px',
    fontSize: '12px',
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground2,
    border: `1px solid ${tokens.colorNeutralStroke2}`
  }
})
