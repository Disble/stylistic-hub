import { makeStyles, tokens } from '@fluentui/react-components'
import type { ProposalStageName } from '../../../shared/bridge'

/** What each stage says while Pi is in it. */
export const LIVE_LABELS: Record<ProposalStageName, string> = {
  reading: 'Reading the profile…',
  waiting: 'Waiting for the model…',
  working: 'Working…',
  thinking: 'Thinking…',
  writing: 'Writing the changes…',
  checking: 'Checking the changes…'
}

/** What each stage says once it is over, given how long it took. */
export const DONE_LABELS: Record<ProposalStageName, (duration: string) => string> = {
  reading: (duration) => `Read the profile · ${duration}`,
  waiting: (duration) => `Waited for the model · ${duration}`,
  working: (duration) => `Worked · ${duration}`,
  thinking: (duration) => `Thought for ${duration}`,
  writing: (duration) => `Wrote the changes · ${duration}`,
  checking: (duration) => `Checked the changes · ${duration}`
}

/** Griffel classes of the list of stages. */
export const useStyles = makeStyles({
  root: { display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start', minWidth: 0 },
  list: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
  done: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground3
  },
  check: { width: '12px', height: '12px', flexShrink: 0, color: '#0e700e' },
  thinking: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    maxWidth: '100%'
  },
  summary: {
    cursor: 'pointer',
    width: 'fit-content',
    borderRadius: '4px',
    ':hover': { color: tokens.colorNeutralForeground2 },
    ':focus-visible': { outline: `2px solid ${tokens.colorBrandStroke1}`, outlineOffset: '2px' }
  },
  thought: {
    margin: '6px 0 0',
    padding: '8px 10px',
    maxHeight: '160px',
    overflowY: 'auto',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground2
  }
})
