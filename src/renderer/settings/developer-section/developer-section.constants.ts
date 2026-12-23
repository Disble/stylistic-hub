import { makeStyles } from '@fluentui/react-components'

/** The section's title. */
export const TITLE = 'Developer'

/** Under the title. */
export const CAPTION =
  'Tools to study how the corrector behaves. Both are off by default. Everything stays on this computer and nothing here changes your documents.'

/** The two switches, in order: what they are called and what they do. */
export const SWITCHES = [
  { name: 'metrics', title: 'Metrics', description: 'Usage, tokens and cost of your analyses.' },
  {
    name: 'experiments',
    title: 'Datasets and experiments',
    description:
      'Recorded analyses and the tests your agent runs on them, to compare a changed pipeline with what was saved.'
  }
] as const

/** Griffel classes: the card holds the rows, which bring their own spacing. */
export const useStyles = makeStyles({
  card: { gap: 0, padding: '0 20px' }
})
