import { makeStyles, tokens } from '@fluentui/react-components'
import type { ExploreList } from './explore-lists'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** What the screen is for, under its title. */
export const DESCRIPTION = 'Narrow down to the cases you want to look at, then open one.'

/** Shown in place of the table when the filters match nothing. */
export const EMPTY = {
  title: 'Nothing matches these filters',
  hint: 'Remove a filter or change the search to see more.'
}

/** What each list's items are called, in the singular and the plural. */
export const NOUNS: Record<ExploreList, [string, string]> = {
  analyses: ['analysis', 'analyses'],
  requests: ['model call', 'model calls'],
  suggestions: ['suggestion', 'suggestions']
}

/** Griffel classes: the screen of the mockup, a header band over a scrolling body. */
export const useStyles = makeStyles({
  description: { margin: 0, color: tokens.colorNeutralForeground2 },
  control: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '4px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  group: { display: 'flex' },
  show: {
    minWidth: 'unset',
    height: '32px',
    padding: '0 12px',
    borderRadius: 0,
    marginLeft: '-1px',
    fontWeight: tokens.fontWeightRegular,
    ':first-child': {
      marginLeft: 0,
      borderRadius: `${tokens.borderRadiusMedium} 0 0 ${tokens.borderRadiusMedium}`
    },
    ':last-child': { borderRadius: `0 ${tokens.borderRadiusMedium} ${tokens.borderRadiusMedium} 0` }
  },
  showOn: { fontWeight: tokens.fontWeightSemibold },
  body: {
    flex: '0 0 auto',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '16px',
    padding: '20px 32px 32px'
  },
  // The mockup's box is 32px of content inside its 1px border.
  search: { height: '34px', '& .fui-Input__contentBefore': { paddingRight: '6px' } },
  searchIcon: { width: '14px', height: '14px' },
  notices: { padding: '16px 32px 0' },
  summary: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    rowGap: '4px',
    padding: '48px 0',
    textAlign: 'center'
  },
  emptyTitle: { fontWeight: tokens.fontWeightSemibold },
  hint: { color: tokens.colorNeutralForeground2 },
  foot: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: '12px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  more: { fontWeight: tokens.fontWeightSemibold }
})
