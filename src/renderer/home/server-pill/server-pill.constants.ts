import { makeStyles, tokens } from '@fluentui/react-components'
import type { ServerStatus } from '../../../shared/bridge'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  pill: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 10px',
    borderRadius: tokens.borderRadiusCircular,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200
  },
  dot: { width: '8px', height: '8px', borderRadius: '50%' }
})

/** The dot colors of the server pill, by state. */
export const DOT = {
  starting: tokens.colorPaletteBlueBorderActive,
  running: tokens.colorPaletteGreenBackground3,
  restarting: tokens.colorPaletteRedBackground3,
  'rolled-back': tokens.colorPaletteYellowBackground3
} as const satisfies Record<ServerStatus['state'], string>
