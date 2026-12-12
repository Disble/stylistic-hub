import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the editor frame. */
export const useStyles = makeStyles({
  frame: {
    flexGrow: 1,
    minHeight: 0,
    minWidth: 0,
    display: 'flex',
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusLarge,
    overflow: 'hidden',
    '& .cm-editor': { flexGrow: 1, minWidth: 0, height: '100%' },
    '& .cm-scroller': { overflow: 'auto' }
  }
})
