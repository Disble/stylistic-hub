import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../recorded-parts'

/** Griffel classes: a suggestion marked as the word processor marks it, with the pill the mockups put after it. */
export const useStyles = makeStyles({
  paragraph: { margin: 0 },
  quote: { fontFamily: TEXT_FACE, fontSize: tokens.fontSizeBase400, lineHeight: '22px' },
  quoteStrong: { fontWeight: tokens.fontWeightSemibold },
  // A suggestion that can be picked is a button that looks like the text around it.
  pick: {
    border: 0,
    padding: 0,
    background: 'transparent',
    font: 'inherit',
    color: 'inherit',
    cursor: 'pointer',
    textAlign: 'inherit'
  },
  selected: {
    outline: `2px solid ${tokens.colorBrandStroke1}`,
    outlineOffset: '2px',
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: tokens.colorBrandBackground2
  }
})
