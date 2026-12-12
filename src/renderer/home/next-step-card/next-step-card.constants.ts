import { makeStyles, tokens } from '@fluentui/react-components'
import type { ServerStatus } from '../../../shared/bridge'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  next: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: '16px' },
  nextIcon: {
    width: '44px',
    height: '44px',
    flex: '0 0 44px',
    borderRadius: tokens.borderRadiusMedium,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1
  },
  readyIcon: {
    backgroundColor: tokens.colorPaletteGreenBackground1,
    color: tokens.colorPaletteGreenForeground1
  },
  nextText: { flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
  nextTitle: { margin: 0, fontSize: tokens.fontSizeBase300, fontWeight: tokens.fontWeightSemibold },
  muted: { margin: 0, color: tokens.colorNeutralForeground2 }
})

/** The server step's text while the server is not running yet. */
export const SERVER_STEP = {
  starting: { title: 'The local server is starting', body: 'This takes a few seconds.' },
  restarting: {
    title: 'The local server stopped',
    body: 'The hub is starting it again. If it keeps stopping, the Server screen says why.'
  },
  'rolled-back': {
    title: 'A server update failed',
    body: 'The hub rolled it back or stopped the server. The Server screen says why.'
  }
} as const satisfies Record<Exclude<ServerStatus['state'], 'running'>, { title: string; body: string }>
