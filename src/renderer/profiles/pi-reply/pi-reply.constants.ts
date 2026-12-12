import { makeStyles } from '@fluentui/react-components'

/** Griffel classes of a reply from Pi. */
export const useStyles = makeStyles({
  reply: { display: 'flex', gap: '10px' },
  avatar: {
    flex: '0 0 26px',
    height: '26px',
    borderRadius: '50%',
    backgroundColor: '#f1eafa',
    color: '#5c2e91',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  spark: { width: '15px', height: '15px', stroke: 'currentColor', fill: 'none', strokeWidth: '1.5' },
  body: { display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' },
  text: { margin: 0 }
})
