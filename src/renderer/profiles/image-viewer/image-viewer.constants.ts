import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the large view of a picture. */
export const useStyles = makeStyles({
  surface: {
    width: 'fit-content',
    maxWidth: '92vw',
    padding: '12px',
    backgroundColor: tokens.colorNeutralBackground1
  },
  body: { maxHeight: '90vh' },
  title: { fontSize: tokens.fontSizeBase300, overflowWrap: 'anywhere' },
  content: { display: 'flex', justifyContent: 'center', minHeight: 0, overflow: 'auto' },
  image: {
    display: 'block',
    maxWidth: '100%',
    maxHeight: '78vh',
    objectFit: 'contain',
    borderRadius: tokens.borderRadiusMedium
  }
})
