import { tokens } from '@fluentui/react-components'

/** The name of the highlight the page paints on every match. */
export const MATCHES = 'hub-find-matches'

/** The name of the highlight on the match the author is at. */
export const CURRENT = 'hub-find-current'

/** The colors of the two highlights; the stylesheet is drawn with the find box. */
export const HIGHLIGHT_CSS = `
::highlight(${MATCHES}) { background-color: ${tokens.colorPaletteYellowBackground2}; color: inherit; }
::highlight(${CURRENT}) { background-color: ${tokens.colorPaletteDarkOrangeBackground3}; color: ${tokens.colorNeutralForegroundStaticInverted}; }
`
