import { makeStyles, tokens } from '@fluentui/react-components'
import type { CanvasCardKind } from '../../../shared/bridge'

/** The title of each kind in the card's header, as the mockup names the prebuilt cards. */
export const CARD_TITLES: Record<CanvasCardKind, string> = {
  requirements: 'Requirements',
  replay_plan: 'Replay plan',
  progress: 'Progress',
  result: 'Result',
  text_before_now: 'Text before and now',
  choose_one: 'Choose one',
  conclusion: 'Conclusion'
}

/** What the tag in a card's header says: the hub drew it, as opposed to a view the agent built. */
export const CARD_TAG = 'Hub card'

/** Said in place of a card whose test is not among the experiment's, which only a stale read leaves. */
export const NO_TEST = 'This card shows a test that is not in this experiment.'

/** Said by a card that draws a test's outcome before the test is done. */
export const NOT_FINISHED = 'The test has not finished yet.'

/** Said by the progress card of a test the user has not started. */
export const NOT_STARTED = 'Waiting for you to start it.'

/** Said by a "Text before and now" card whose test no longer holds the part it shows. */
export const NO_PART = 'The test holds no such part.'

/** Griffel classes: the card's frame as the mockup draws it, and what its bodies share. */
export const useStyles = makeStyles({
  card: {
    position: 'absolute',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    borderRadius: tokens.borderRadiusLarge,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    cursor: 'default'
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    padding: '8px 14px',
    backgroundColor: tokens.colorNeutralBackground2,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`
  },
  title: { fontWeight: tokens.fontWeightSemibold },
  tag: {
    height: '20px',
    paddingInline: '8px',
    borderRadius: '10px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    backgroundColor: tokens.colorNeutralBackground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: '18px',
    color: tokens.colorNeutralForeground2,
    whiteSpace: 'nowrap'
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '10px',
    padding: '12px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    // The values of a fact list sit against the right edge, as the mockup's cards set them.
    '& dd': { textAlign: 'right' }
  },
  strong: { fontWeight: tokens.fontWeightSemibold },
  quiet: { margin: 0, color: tokens.colorNeutralForeground2 },
  text: { margin: 0 },
  row: { display: 'flex', justifyContent: 'space-between', columnGap: '8px' },
  requirement: { display: 'flex', alignItems: 'flex-start', columnGap: '8px' },
  box: {
    flex: '0 0 14px',
    width: '14px',
    height: '14px',
    marginTop: '2px',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.borderRadiusSmall,
    border: `1px solid ${tokens.colorNeutralStrokeAccessible}`,
    color: tokens.colorNeutralForegroundOnBrand
  },
  boxMet: {
    backgroundColor: tokens.colorBrandBackground,
    border: `1px solid ${tokens.colorBrandBackground}`
  },
  chips: { display: 'flex', flexWrap: 'wrap', gap: '6px' },
  options: { display: 'flex', flexDirection: 'column', rowGap: '8px' },
  option: { width: '100%' },
  running: { display: 'flex', alignItems: 'center', columnGap: '8px' },
  added: { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: '6px' }
})
