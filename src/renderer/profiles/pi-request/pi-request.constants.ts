import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the user's side of the conversation. */
export const useStyles = makeStyles({
  request: {
    alignSelf: 'flex-end',
    maxWidth: '280px',
    margin: 0,
    padding: '8px 12px',
    backgroundColor: tokens.colorBrandBackground2,
    borderRadius: `${tokens.borderRadiusXLarge} ${tokens.borderRadiusXLarge} ${tokens.borderRadiusSmall} ${tokens.borderRadiusXLarge}`,
    overflowWrap: 'anywhere',
    whiteSpace: 'pre-wrap'
  },
  images: { marginTop: '8px' },
  quote: {
    display: '-webkit-box',
    margin: '0 0 6px',
    paddingLeft: '8px',
    borderLeft: `2px solid ${tokens.colorBrandStroke1}`,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2,
    '-webkit-line-clamp': '3',
    '-webkit-box-orient': 'vertical',
    overflow: 'hidden'
  }
})
