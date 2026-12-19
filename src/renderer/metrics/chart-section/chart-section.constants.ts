import { makeStyles } from '@fluentui/react-components'
import type { Measure } from '../metrics-chart'

/** The two measures the chart switches between. */
export const MEASURES: { value: Measure; label: string }[] = [
  { value: 'tokens', label: 'Tokens' },
  { value: 'cost', label: 'Cost' }
]

/** Griffel classes: the heading over the chart. */
export const useStyles = makeStyles({
  section: { display: 'flex', flexDirection: 'column', rowGap: '12px' }
})
