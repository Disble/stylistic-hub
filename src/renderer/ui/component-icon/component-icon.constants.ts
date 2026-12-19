import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: one 40px tile for every component, its logo or icon at 24px in the middle. */
export const useStyles = makeStyles({
  tile: {
    flex: '0 0 auto',
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground3,
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    boxSizing: 'border-box'
  },
  logo: { width: '24px', height: '24px', display: 'block' },
  server: { color: tokens.colorPaletteGrapeForeground2 },
  module: { color: tokens.colorNeutralForeground3 }
})
