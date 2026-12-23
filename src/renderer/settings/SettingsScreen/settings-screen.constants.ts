import { makeStyles } from '@fluentui/react-components'

/** What the screen is for. */
export const DESCRIPTION = 'How the hub behaves on this computer.'

/** What the hub is waiting for while the server starts. */
export const WAITING = 'Loading the settings'

/** Griffel classes: the sections stack at the width of the approved mockup. */
export const useStyles = makeStyles({
  sections: { display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '820px' }
})
