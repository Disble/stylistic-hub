import { makeStyles, tokens } from '@fluentui/react-components'

/** What the screen is for; the marked word is the one the cards use for a step that can be adjusted. */
export const DESCRIPTION = {
  before:
    'How Stylistic reviews your manuscript, from Word and back. The steps always run in this order. Steps marked ',
  mark: 'Adjust',
  after: ' are yours to change; the rest are handled for you.'
}

/** Griffel classes: the header band of the approved mockup. */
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
  heading: { flex: '1 1 480px', maxWidth: '680px' },
  title: {
    margin: '0 0 6px',
    fontSize: tokens.fontSizeHero800,
    lineHeight: tokens.lineHeightHero800,
    fontWeight: tokens.fontWeightSemibold
  },
  description: { margin: 0, color: tokens.colorNeutralForeground2 },
  mark: { color: tokens.colorBrandForeground1, fontWeight: tokens.fontWeightSemibold }
})
