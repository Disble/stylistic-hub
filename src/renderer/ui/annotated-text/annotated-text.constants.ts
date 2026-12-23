import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../../datasets/recorded-parts'

/** Griffel classes: one recorded text panel, its head and its marked paragraphs. */
export const useStyles = makeStyles({
  panel: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  head: {
    padding: '12px 20px',
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    backgroundColor: tokens.colorNeutralBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  title: {
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1
  },
  text: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '14px',
    padding: '20px 24px',
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    lineHeight: '28px'
  }
})
