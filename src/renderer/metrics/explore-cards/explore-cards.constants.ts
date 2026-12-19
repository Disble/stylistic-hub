import { makeStyles, tokens } from '@fluentui/react-components'
import type { ExploreList } from '../explore-view/explore-lists'

/** What each card counts, in the singular and the plural, and the words of its link; in the order of the cards. */
export const CARDS: { list: ExploreList; one: string; many: string; link: string }[] = [
  { list: 'analyses', one: 'analysis', many: 'analyses', link: 'Explore analyses' },
  { list: 'requests', one: 'model call', many: 'model calls', link: 'Explore model calls' },
  { list: 'suggestions', one: 'suggestion', many: 'suggestions', link: 'Explore suggestions' }
]

/** Griffel classes: three cards in a row, each with its count at the left and its link at the right. */
export const useStyles = makeStyles({
  row: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    columnGap: '16px',
    // The mockup puts the cards 21px under the header and 47px over the first chart's title.
    marginTop: '-3px',
    marginBottom: '4px'
  },
  card: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: '12px',
    padding: '14px 16px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2
  },
  figure: {
    display: 'block',
    fontSize: '18px',
    lineHeight: '22px',
    fontWeight: tokens.fontWeightSemibold
  },
  noun: {
    display: 'block',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  link: { fontSize: '13px', whiteSpace: 'nowrap' }
})
