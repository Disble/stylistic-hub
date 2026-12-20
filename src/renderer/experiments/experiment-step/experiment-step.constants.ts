import { makeStyles, tokens } from '@fluentui/react-components'
import type { StepStatus } from './experiment-step.types'

/** What each status says beside the title of its step. */
export const STATUS_TEXT: Record<StepStatus, string> = {
  done: 'Done',
  current: 'Current step',
  pending: 'Pending'
}

/** Griffel classes: a step of the experiment page, its circle and line on the left and its card on the right. */
export const useStyles = makeStyles({
  step: { display: 'flex', columnGap: '20px', alignItems: 'stretch' },
  rail: {
    flex: 'none',
    width: '28px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    rowGap: '6px',
    paddingTop: '18px'
  },
  circle: {
    flex: 'none',
    width: '28px',
    height: '28px',
    borderRadius: tokens.borderRadiusCircular,
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    fontWeight: tokens.fontWeightSemibold
  },
  done: { backgroundColor: tokens.colorPaletteGreenForeground1, color: tokens.colorNeutralForegroundOnBrand },
  current: { backgroundColor: tokens.colorBrandBackground, color: tokens.colorNeutralForegroundOnBrand },
  pending: { backgroundColor: tokens.colorNeutralStroke2, color: tokens.colorNeutralForeground2 },
  line: {
    flex: '1 1 auto',
    width: '2px',
    borderRadius: '1px',
    backgroundColor: tokens.colorNeutralStroke1
  },
  card: {
    flex: '1 1 0',
    minWidth: 0,
    marginBottom: '24px',
    padding: '20px 24px 24px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2,
    display: 'flex',
    flexDirection: 'column',
    rowGap: '16px'
  },
  cardLast: { marginBottom: 0 },
  cardCurrent: { border: `1px solid ${tokens.colorBrandStroke1}` },
  heading: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: '12px', rowGap: '4px' },
  status: { color: tokens.colorNeutralForeground2 },
  statusCurrent: { color: tokens.colorBrandForeground1, fontWeight: tokens.fontWeightSemibold }
})
