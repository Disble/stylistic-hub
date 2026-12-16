import { makeStyles, tokens } from '@fluentui/react-components'
import type { BadgeProps } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  failure: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '8px' },
  retry: { minWidth: 0 },
  error: {
    margin: 0,
    color: tokens.colorPaletteRedForeground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  }
})

/** What the card says about the download, and the color of its badge. */
export const NOT_DOWNLOADED = { label: 'Not downloaded', color: 'informative' } as const satisfies {
  label: string
  color: NonNullable<BadgeProps['color']>
}
