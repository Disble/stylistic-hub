import { makeStyles, tokens } from '@fluentui/react-components'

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
  group: { display: 'flex' },
  periodButton: {
    minWidth: 'unset',
    height: '32px',
    padding: '0 10px',
    borderRadius: 0,
    marginLeft: '-1px',
    fontWeight: tokens.fontWeightRegular
  },
  periodOn: { fontWeight: tokens.fontWeightSemibold },
  periodFirst: {
    borderTopLeftRadius: tokens.borderRadiusMedium,
    borderBottomLeftRadius: tokens.borderRadiusMedium,
    marginLeft: 0
  },
  periodLast: {
    borderTopRightRadius: tokens.borderRadiusMedium,
    borderBottomRightRadius: tokens.borderRadiusMedium
  },
  date: { width: '132px' },
  documents: { minWidth: '160px' }
})
