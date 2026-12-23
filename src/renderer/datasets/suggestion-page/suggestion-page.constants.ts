import { makeStyles, tokens } from '@fluentui/react-components'
import { TEXT_FACE } from '../recorded-parts'

/** What the screen is for, under its title, when an experiment can be started from the suggestion. */
export const DESCRIPTION =
  'The step that produced this suggestion, what that step received and what it answered. To test a change against it, start an experiment from it.'

/** What the screen is for when an agent alone takes the suggestion, as on the screen an experiment opens it from. */
export const AGENT_DESCRIPTION =
  'The step that produced this suggestion, what that step received and what it answered. To test a change against it, give its reference to your agent.'

/** What the copy button says. */
export const COPY_REFERENCE = 'Copy reference for your agent'

/** What it says for a moment after the reference was copied. */
export const COPIED_REFERENCE = 'Copied'

/** Said when the record does not tie the suggestion to a step. */
export const NO_STEP = 'The record does not say which step produced this suggestion.'

/** What the blocks of a step's input are called here when the step of Metrics calls them otherwise. */
export const BLOCK_TITLES: Record<string, string> = { 'Static check findings': 'Quick checks findings' }

/** Said where the record lacks a figure of the step. */
export const NOT_RECORDED = 'Not recorded'

/** Said where a suggestion gave no reason, as a comment may not. */
export const NO_REASON = 'None recorded'

/** Griffel classes: the cards of the mockup, the suggestion's in two columns beside the step's text. */
export const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '24px',
    alignItems: 'flex-start',
    padding: '24px 32px 32px'
  },
  left: { flex: '2 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', rowGap: '16px' },
  right: { flex: '3 1 480px' },
  action: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', rowGap: '4px' },
  buttons: { display: 'inline-flex', columnGap: '8px' },
  copy: { height: '32px', fontWeight: tokens.fontWeightSemibold },
  // Beside Start the copy keeps that button's height; alone it stands taller, as the mockup drew it.
  copyAlone: { height: '44px', fontWeight: tokens.fontWeightSemibold },
  reference: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  code: { fontFamily: tokens.fontFamilyMonospace, color: tokens.colorNeutralForeground1 },
  note: {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2
  },
  context: {
    padding: '10px 14px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    fontFamily: TEXT_FACE,
    fontSize: tokens.fontSizeBase400,
    lineHeight: '30px'
  },
  blocks: { display: 'flex', flexDirection: 'column', rowGap: '16px' },
  // A text shows whole, as the mockup's: the panel of Metrics gives each block a share of its height, this card does not.
  block: { flex: '0 0 auto', minHeight: 'unset', maxHeight: 'none' },
  answered: { paddingTop: '16px', borderTop: `1px solid ${tokens.colorNeutralStroke3}` }
})
