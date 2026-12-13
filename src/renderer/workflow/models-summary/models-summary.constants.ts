import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the models card of the approved mockup's header band. */
export const useStyles = makeStyles({
  summary: {
    flex: '0 1 380px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '12px 14px',
    borderRadius: '8px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  title: { fontWeight: tokens.fontWeightSemibold },
  text: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  action: {
    alignSelf: 'flex-start',
    marginTop: '4px',
    fontSize: '13px',
    fontWeight: tokens.fontWeightSemibold
  }
})
