import { makeStyles, tokens } from '@fluentui/react-components'

/** Said in place of the title when the document has none. */
export const UNTITLED = 'your document'

/** What the banner tells the person to do meanwhile. */
export const KEEP_WRITING = 'You can keep writing in Word.'

/** Griffel classes: the blue band of the approved mockup. */
export const useStyles = makeStyles({
  banner: {
    alignSelf: 'flex-start',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 14px',
    borderRadius: '6px',
    backgroundColor: '#ebf3fc',
    border: '1px solid #b4d6fa'
  },
  icon: { flex: '0 0 auto', color: tokens.colorBrandForeground1 },
  title: { fontWeight: tokens.fontWeightSemibold }
})
