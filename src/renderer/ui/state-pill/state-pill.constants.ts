import { makeStyles, tokens } from '@fluentui/react-components'
import type { StateTone } from './state-pill.types'

/** How each tone draws its Fluent badge: the pill of a finished thing is tinted, a thing not started is outlined. */
export const BADGE: Record<
  StateTone,
  { appearance: 'tint' | 'outline'; color: 'success' | 'brand' | 'danger' | 'informative' }
> = {
  success: { appearance: 'tint', color: 'success' },
  brand: { appearance: 'tint', color: 'brand' },
  danger: { appearance: 'tint', color: 'danger' },
  neutral: { appearance: 'outline', color: 'informative' }
}

/** Griffel classes: the mockups' pill is 22px high, 8px in from its edges, 6px between dot and word, in semibold. */
export const useStyles = makeStyles({
  pill: {
    height: '22px',
    paddingInline: '8px',
    columnGap: '6px',
    fontWeight: tokens.fontWeightSemibold,
    '& .fui-Badge__icon': { margin: 0 }
  },
  dot: {
    flex: '0 0 8px',
    width: '8px',
    height: '8px',
    boxSizing: 'border-box',
    borderRadius: tokens.borderRadiusCircular
  },
  success: { backgroundColor: tokens.colorPaletteGreenForeground1 },
  danger: { backgroundColor: tokens.colorPaletteRedForeground1 },
  brand: {
    border: `1.5px solid ${tokens.colorBrandBackground}`,
    backgroundImage: `linear-gradient(90deg, ${tokens.colorBrandBackground} 50%, transparent 50%)`
  },
  neutral: { border: `1px solid ${tokens.colorNeutralForeground3}` }
})
