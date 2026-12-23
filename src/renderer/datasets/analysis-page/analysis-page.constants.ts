import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../recorded-parts'

/** Said in place of the text when the record holds no part of the analysis. */
export const NO_PARTS = 'This analysis recorded no parts.'

/** Said under the side card: how to pick a suggestion. */
export const PICK_HINT = 'Select any suggestion in the text.'

/** Griffel classes: the body under the band, the text of the part beside the selected suggestion. */
export const useStyles = makeStyles({
  body: { display: 'flex', flexDirection: 'column', rowGap: '16px', padding: '20px 32px 32px' },
  columns: { display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'flex-start' },
  text: {
    flex: '3 1 560px',
    minWidth: 0,
    overflow: 'hidden',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2
  },
  textHead: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: '8px',
    padding: '10px 24px',
    borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    backgroundColor: tokens.colorNeutralBackground2
  },
  partName: { fontWeight: tokens.fontWeightSemibold },
  small: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  paragraphs: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '14px',
    padding: '20px 24px 24px',
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    lineHeight: '30px'
  },
  note: {
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  side: { flex: '1 1 300px' },
  open: { height: '44px', fontWeight: tokens.fontWeightSemibold },
  hint: {
    margin: 0,
    paddingTop: '12px',
    borderTop: `1px solid ${tokens.colorNeutralStroke3}`,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  }
})
