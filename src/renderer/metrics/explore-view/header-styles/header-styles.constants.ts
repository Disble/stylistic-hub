import { makeStyles, tokens } from '@fluentui/react-components'

/**
 * Griffel classes the Explore view and the analysis detail share: the screen that scrolls, the band of the mockup
 * with its breadcrumb and title.
 */
export const useHeaderStyles = makeStyles({
  screen: {
    flex: '1 1 auto',
    minHeight: 0,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    backgroundColor: tokens.colorNeutralBackground1
  },
  band: {
    flex: '0 0 auto',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '16px 32px',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    padding: '20px 32px',
    backgroundColor: tokens.colorNeutralBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`
  },
  heading: { display: 'flex', flexDirection: 'column', rowGap: '6px' },
  crumbs: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  // Fluent sets a link in its own size; the breadcrumb is as small as the text around it.
  crumb: { fontSize: 'inherit', lineHeight: 'inherit' },
  title: {
    margin: 0,
    fontSize: tokens.fontSizeHero800,
    lineHeight: tokens.lineHeightHero800,
    fontWeight: tokens.fontWeightSemibold
  }
})
