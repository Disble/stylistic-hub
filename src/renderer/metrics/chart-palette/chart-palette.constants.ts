import { stylisticTheme } from '../../theme'

/**
 * The only colours the Metrics charts use, taken from the hub's theme: the brand blue, its light tint, a dark
 * neutral and a light neutral. A chart takes its colours as data, so it gets the values of the tokens, not
 * `var(--...)` references.
 */
export const CHART_COLORS = {
  brand: stylisticTheme.colorBrandBackground,
  brandTint: stylisticTheme.colorBrandBackground2Pressed,
  dark: stylisticTheme.colorNeutralStrokeAccessible,
  light: stylisticTheme.colorNeutralStrokeSubtle
}
