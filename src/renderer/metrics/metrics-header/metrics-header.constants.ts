import { makeStyles, tokens } from '@fluentui/react-components'
import { PERIODS } from '../period'
import type { Period } from '../period'

/** The period buttons, in order. */
export const PERIOD_OPTIONS: { value: Period; label: string }[] = PERIODS.map((entry) => ({
  value: entry,
  label: entry
}))

/** What the screen is for, under its title. */
export const DESCRIPTION =
  'What your analyses cost and what became of their suggestions. Kept on this computer; nothing is sent anywhere.'

/** Griffel classes: the header band of the approved mockup, with the period and document controls on its right. */
export const useStyles = makeStyles({
  band: {
    flex: '0 0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '16px 32px',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: '24px 32px 20px',
    backgroundColor: tokens.colorNeutralBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`
  },
  heading: { flex: '1 1 360px', maxWidth: '620px' },
  title: {
    margin: '0 0 6px',
    fontSize: tokens.fontSizeHero800,
    lineHeight: tokens.lineHeightHero800,
    fontWeight: tokens.fontWeightSemibold
  },
  description: { margin: 0, color: tokens.colorNeutralForeground2 },
  controls: { display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' },
  control: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '4px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  field: { rowGap: '4px' },
  fieldLabel: {
    padding: 0,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground2
  },
  date: { width: '132px' },
  documents: { minWidth: '160px' }
})
