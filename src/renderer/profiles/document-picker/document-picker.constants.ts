import { makeStyles } from '@fluentui/react-components'

/** Griffel classes of the picker. */
export const useStyles = makeStyles({
  // The picker yields width to the header's actions on a narrow window rather than wrapping them.
  root: { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 1, minWidth: 0 },
  select: { width: '320px', minWidth: '160px', flexShrink: 1 },
  title: { width: '240px', minWidth: '160px', flexShrink: 1 }
})
