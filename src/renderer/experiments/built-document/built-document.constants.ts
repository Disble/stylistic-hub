import { stylisticTheme as theme } from '../../theme'

/**
 * What a frame that shows a view the agent built may load: nothing from anywhere, only the inline styles of the
 * document and images given as `data:` URLs. A page the agent writes cannot call the network, even if a script ran.
 */
export const BUILT_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:"

/** The hub's own look as CSS, at the size of a card's text on the canvas (15px, which the canvas opens at 80% of), taken from its theme: the fonts, the colors and the spacing of the cards it draws itself. */
export const BUILT_STYLE = `
html { color-scheme: light; }
body { margin: 0; padding: 0; font-family: ${theme.fontFamilyBase}; font-size: 15px; line-height: 20px; color: ${theme.colorNeutralForeground1}; background: ${theme.colorNeutralBackground1}; }
h1, h2, h3, h4 { margin: 0 0 8px; font-size: 15px; line-height: 20px; font-weight: ${theme.fontWeightSemibold}; }
p, ul, ol { margin: 0 0 8px; }
a { color: ${theme.colorBrandForeground1}; }
code, pre { font-family: ${theme.fontFamilyMonospace}; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 4px 0; text-align: left; border-bottom: 1px solid ${theme.colorNeutralStroke2}; }
small, .quiet { color: ${theme.colorNeutralForeground2}; }
`.trim()
