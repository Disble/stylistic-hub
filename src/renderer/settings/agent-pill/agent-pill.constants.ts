import { makeStyles, tokens } from '@fluentui/react-components'

/** What the pill says once an agent called since the backend started. */
export const CONNECTED = 'Agent connected'

/** What the pill says while none has. */
export const NONE_YET = 'No agent yet'

/** Griffel classes: the approved mockup's pill is 22px high, 8px in from its edges, 6px between dot and words, in regular weight. */
export const useStyles = makeStyles({
  pill: {
    height: '22px',
    paddingInline: '8px',
    columnGap: '6px',
    fontWeight: tokens.fontWeightRegular,
    '& .fui-Badge__icon': { margin: 0 }
  }
})
