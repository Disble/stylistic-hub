import { makeStyles, tokens } from '@fluentui/react-components'
import type { ExperimentComparison, ExperimentTest } from '../../../shared/bridge'
import type { StateTone } from '../../ui/state-pill'

/** The model steps a test of one recorded step can send again, as the record names them. */
export const RECORDED_STEPS = ['profile-update', 'feedback', 'profile-chat']

/** How each state of a test reads on its pill. */
export const TEST_PILLS: Record<ExperimentTest['state'], { text: string; tone: StateTone }> = {
  planned: { text: 'Planned', tone: 'neutral' },
  running: { text: 'Running', tone: 'brand' },
  done: { text: 'Done', tone: 'success' },
  failed: { text: 'Failed', tone: 'danger' }
}

/** What the loss label says: the accepted suggestions lost, against what the unchanged prompt loses by itself. */
export const LABEL_TEXT: Record<NonNullable<ExperimentComparison['label']>, string> = {
  normal: 'Normal: no more lost than the unchanged prompt loses by itself',
  doubtful: 'Doubtful: one more lost than the unchanged prompt loses by itself',
  worse: 'Worse: more lost than the unchanged prompt loses by itself'
}

/** What a part says when the record did not keep something the replay needed, so today's value was used. */
export const FROM_CURRENT = {
  genre: 'the genre of the document',
  instructions: 'your correction instructions'
}

/** The words of the button that starts a test, and of the same button once asked. */
export const START = { ready: 'Start test', asked: 'Starting…' }

/** Said beside the start button: a test spends the author's provider tokens, and only this button starts it. */
export const SPENDS = 'Nothing is spent until you start it.'

/** Said of a test that is running. */
export const RUNNING_TEXT = 'Running now. This page refreshes by itself when it ends.'

/** Said of a test that failed: a test is never run twice. */
export const FAILED_HINT =
  'A failed test is not run again. Ask your agent to repeat it: that plans a new test here for you to start.'

/** Griffel classes: one test inside the tests step. */
export const useStyles = makeStyles({
  card: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '12px',
    padding: '16px 20px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  head: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '12px', rowGap: '4px' },
  small: { color: tokens.colorNeutralForeground2 },
  start: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: '12px', rowGap: '8px' },
  startText: { color: tokens.colorNeutralForeground2 },
  running: { display: 'flex', alignItems: 'center', columnGap: '8px' },
  part: { display: 'flex', flexDirection: 'column', rowGap: '8px' },
  partName: { fontWeight: tokens.fontWeightSemibold },
  errorText: { margin: 0 }
})
