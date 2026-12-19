import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the mark and its word. */
export const useStyles = makeStyles({
  status: { display: 'inline-flex', alignItems: 'center', columnGap: '6px' },
  mark: { width: '8px', height: '8px', borderRadius: tokens.borderRadiusSmall },
  round: { borderRadius: tokens.borderRadiusCircular },
  success: { backgroundColor: tokens.colorPaletteGreenForeground1 },
  danger: { backgroundColor: tokens.colorStatusDangerBackground3 },
  warning: { backgroundColor: tokens.colorStatusWarningForeground1 },
  brand: { backgroundColor: tokens.colorBrandBackground },
  neutral: { backgroundColor: tokens.colorNeutralForeground3 }
})
