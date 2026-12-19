import { makeStyles } from '@fluentui/react-components'

/** What the screen is for, under its title. */
export const DESCRIPTION =
  'How your suggestions land: what you accept, what gets flagged in your text, and whether it drops over time.'

/** The words of the link to Metrics. */
export const TO_METRICS = 'What it cost, and every model call, is in Metrics'

/** Shown while the hub server starts. */
export const WAITING = 'Starting the hub server…'

/** Griffel classes: the charts, then the link to Metrics at their left. */
export const useStyles = makeStyles({
  body: {
    flex: '0 0 auto',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '24px',
    padding: '24px 32px 32px'
  },
  toMetrics: { alignSelf: 'flex-start' }
})
