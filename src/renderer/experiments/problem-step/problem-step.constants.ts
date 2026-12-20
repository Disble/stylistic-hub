import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../../datasets/recorded-parts'

/** Said when the experiment starts from no suggestion. */
export const NO_PROBLEM = 'The agent opened this experiment without a suggestion to start from.'

/** Said while the recorded analysis is read. */
export const READING = 'Reading the recorded text…'

/** Said when the record no longer holds the suggestion. */
export const NOT_RECORDED = 'The record no longer holds this suggestion.'

/** What the author decided, said as the caption of the mockup says it. */
export const DECISION_WORDS = {
  accept: 'accepted by the author in Word',
  reject: 'rejected by the author in Word',
  none: 'not decided by the author'
}

/** Griffel classes: the author's text in its own face, and the line under it. */
export const useStyles = makeStyles({
  text: { fontFamily: TEXT_FACE, fontSize: tokens.fontSizeBase400, lineHeight: '28px' },
  caption: { color: tokens.colorNeutralForeground2 },
  foot: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px'
  },
  buttons: { display: 'flex', flexShrink: 0, columnGap: '8px' },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 }
})
