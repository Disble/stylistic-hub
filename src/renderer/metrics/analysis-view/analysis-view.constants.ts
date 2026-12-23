import { makeStyles, tokens } from '@fluentui/react-components'
import type { ObservabilityAnalysisDetail } from '../../../shared/bridge'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Shown in place of the steps when the record holds none for the analysis. */
export const NO_STEPS = 'This analysis recorded no steps.'

/** The readings of one analysis, in order: its steps first, then the recorded text. */
export const DETAIL_TABS = [
  ['steps', 'Steps'],
  ['text', 'Text']
] as const

/** The step whose model call writes the suggestions. */
export const CORRECTION_STEP = 'correction'

/** The step on this computer that stores the suggestions for the add-in. */
export const SAVE_STEP = 'save'

/** How the header says how the analysis ended, before its total time. */
export const ENDED: Record<NonNullable<ObservabilityAnalysisDetail['status']>, string> = {
  completed: 'completed in',
  partial: 'partly completed in',
  failed: 'failed after',
  canceled: 'canceled after',
  running: 'running for'
}

/** Griffel classes: the screen of the mockup, a header band over the steps and the selected step side by side. */
export const useAnalysisViewStyles = makeStyles({
  line: { margin: 0, color: tokens.colorNeutralForeground2 },
  tiles: { margin: 0, display: 'flex', columnGap: '28px' },
  tileLabel: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  tileValue: {
    margin: 0,
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    fontWeight: tokens.fontWeightSemibold
  },
  notices: { padding: '16px 32px 0' },
  tabs: { padding: '0 32px', borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
  body: {
    flex: '1 1 0',
    minHeight: '480px',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'stretch',
    alignContent: 'flex-start',
    gap: '24px',
    padding: '24px 32px 32px'
  },
  empty: { margin: 0, padding: '24px 32px', color: tokens.colorNeutralForeground2 }
})
