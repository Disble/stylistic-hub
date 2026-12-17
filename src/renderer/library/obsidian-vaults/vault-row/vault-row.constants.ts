import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  row: { display: 'flex', alignItems: 'center', gap: '12px' },
  text: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column' },
  name: { fontSize: tokens.fontSizeBase300 },
  path: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground3,
    overflowWrap: 'anywhere'
  },
  state: {
    flex: '0 0 auto',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold
  },
  none: { color: tokens.colorNeutralForeground3, fontWeight: tokens.fontWeightRegular },
  added: { color: tokens.colorPaletteGreenForeground1 },
  missing: { color: tokens.colorStatusWarningForeground1 },
  // The approved mockup sizes these buttons by their label, not by Fluent's 96px minimum.
  button: { flex: '0 0 auto', minWidth: 0 },
  // The approved mockup's notice is 2px taller than Fluent's, which reflows with a spacer under the text.
  notice: { paddingBottom: '2px' }
})
