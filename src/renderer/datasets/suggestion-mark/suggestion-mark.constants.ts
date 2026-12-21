import { makeStyles, tokens } from '@fluentui/react-components'
import type { PartSuggestion } from '../recorded-parts'

/** How each decision reads on the pill after a suggestion, and the color Fluent gives it. */
export const DECISION_PILLS: Record<
  NonNullable<PartSuggestion['decision']> | 'none',
  { text: string; color: 'success' | 'danger' | 'informative' }
> = {
  accept: { text: 'Accepted', color: 'success' },
  reject: { text: 'Rejected', color: 'danger' },
  none: { text: 'Undecided', color: 'informative' }
}

/** Griffel classes: the removed and added words as the word processor marks them, and the pill after them. */
export const useStyles = makeStyles({
  removed: { color: tokens.colorPaletteRedForeground1, textDecorationLine: 'line-through' },
  added: {
    color: tokens.colorPaletteGreenForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'underline'
  },
  pillPlain: {
    minWidth: 'unset',
    height: 'auto',
    paddingInline: '5px',
    borderRadius: '3px',
    fontSize: '11px',
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold
  },
  pill: {
    minWidth: 'unset',
    height: 'auto',
    paddingInline: '5px',
    borderRadius: '3px',
    marginLeft: '4px',
    verticalAlign: '2px',
    fontFamily: tokens.fontFamilyBase,
    fontSize: '11px',
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold
  }
})
