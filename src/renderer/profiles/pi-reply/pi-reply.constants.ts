import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of a reply from Pi. */
export const useStyles = makeStyles({
  reply: { display: 'flex', gap: '10px' },
  avatar: {
    flex: '0 0 26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: tokens.colorPalettePurpleBackground2,
    color: tokens.colorPalettePurpleForeground2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  body: { display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' },
  text: { margin: 0 }
})
