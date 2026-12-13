import { makeStyles, tokens } from '@fluentui/react-components'

/** Said under the steps when the server is older than the pipeline. */
export const UPDATE_SERVER = 'Update the local server to adjust these steps.'

/**
 * The steps an analysis runs today, for a server too old to describe them. The copy mirrors the server's own
 * catalog (`src/backend/pipeline/pipeline-catalog/`); the renderer may not import backend code.
 */
export const FALLBACK_STEPS: { id: string; title: string; summary: string }[] = [
  { id: 'manuscript', title: 'Your manuscript', summary: 'The text you send from Word.' },
  { id: 'instructions', title: 'Your instructions', summary: 'What you always want, in your own words.' },
  { id: 'correction', title: 'Style review', summary: 'The main step: suggestions that keep your voice.' },
  {
    id: 'suggestions',
    title: 'Suggestions in Word',
    summary: 'Track changes with a comment that explains why.'
  },
  {
    id: 'feedback',
    title: 'Learn from your replies',
    summary: 'When you accept or reject a suggestion with a comment.'
  },
  {
    id: 'profile-update',
    title: 'Learn your style',
    summary: "After each analysis, updates this document's style profile."
  },
  {
    id: 'profile-chat',
    title: 'Edit profiles with Pi',
    summary: 'When you ask Pi to change a profile on Profiles.'
  }
]

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxWidth: '520px'
  },
  step: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: '12px 14px',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1
  },
  summary: { color: tokens.colorNeutralForeground2 },
  note: { margin: 0, color: tokens.colorNeutralForeground2 }
})
