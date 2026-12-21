import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../../datasets/recorded-parts'

/** Said when the experiment starts from no suggestion. */
export const NO_PROBLEM = 'The agent opened this experiment without a suggestion to start from.'

/** Said while the recorded analysis is read. */
export const READING = 'Reading the recorded text…'

/** Said of the model's reason when the record keeps none, as the suggestion screen says it. */
export const NO_REASON = 'None recorded'

/** Said of who made a suggestion when the record does not tie it to a step. */
export const MADE_BY_UNKNOWN = 'Not recorded'

/** Said when the record no longer holds the suggestion. */
export const NOT_RECORDED = 'The record no longer holds this suggestion.'

/** Griffel classes: the author's text in its own face beside the facts, and the line under them. */
export const useStyles = makeStyles({
  problem: { display: 'flex', flexWrap: 'wrap', gap: '24px' },
  text: {
    flex: '1 1 420px',
    minWidth: 0,
    padding: '12px 16px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    backgroundColor: tokens.colorNeutralBackground2,
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    lineHeight: '28px'
  },
  facts: { flex: '1 1 360px', minWidth: 0 },
  code: { fontFamily: tokens.fontFamilyMonospace, fontSize: tokens.fontSizeBase200 },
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
