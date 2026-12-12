import { makeStyles } from '@fluentui/react-components'

/** Griffel classes of the paperclip. */
export const useStyles = makeStyles({
  hidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap'
  },
  attach: { minWidth: 0, flexShrink: 0 }
})
