import { makeStyles, tokens } from '@fluentui/react-components'

/** The block's title. */
export const TITLE = 'Agent connection (MCP)'

/** Under the title while an agent has called. */
export const CAPTION =
  "Tests are run by your agent through this connection. You talk to it in its own window; its cards appear on the experiment's canvas."

/** Under the title while none has: what works without an agent. */
export const CAPTION_NO_AGENT = `${CAPTION} Until one connects, you can look at recorded analyses and stored tests, and no test can be run.`

/** The status of the first row. */
export const STATUS = { connected: 'Connected', none: 'No agent connected' } as const

/** The names of the rows. */
export const LABELS = { tokenFile: 'Token file', address: 'Server address' } as const

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  card: { gap: 0, padding: '0 20px' },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px 24px',
    padding: '12px 0',
    '&:not(:last-child)': { borderBottom: `1px solid ${tokens.colorNeutralStroke3}` }
  },
  status: { display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: tokens.fontWeightSemibold },
  muted: { color: tokens.colorNeutralForeground2 },
  addressRow: { justifyContent: 'flex-start', gap: '8px' },
  label: { flex: '0 0 120px', color: tokens.colorNeutralForeground2 },
  mono: { fontFamily: tokens.fontFamilyMonospace },
  path: { minWidth: 0, overflowWrap: 'anywhere' },
  address: {
    flex: '1 1 220px',
    minWidth: 0,
    padding: '6px 10px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase300,
    overflowWrap: 'anywhere'
  }
})
