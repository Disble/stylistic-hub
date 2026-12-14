import { makeStyles, tokens } from '@fluentui/react-components'

/** What the switch does; the box sits in the header because it applies to every AI step. */
export const DESCRIPTION = 'Speeds up AI steps; may use more subscription.'

/** Griffel classes: the fast-mode box beside the models summary in the approved mockup's header band. */
export const useStyles = makeStyles({
  box: {
    flex: '0 1 220px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '12px 14px',
    borderRadius: '8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  row: { display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontWeight: tokens.fontWeightSemibold },
  description: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  switch: { flex: '0 0 40px', width: '40px', padding: 0, '> label': { display: 'none' } },
  /** Fluent's indicator has a margin of its own; the mockup's switch sits flush in a 20px row. */
  indicator: { margin: 0 }
})
