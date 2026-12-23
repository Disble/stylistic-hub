import type { ObservabilityAuthor } from '../../../../shared/bridge'
import type { HeadlineProps } from '../author-charts.types'

/** What the week chart needs: the weeks, and the share accepted of the period and of the one before. */
export interface AcceptedPerWeekProps extends HeadlineProps {
  weeks: ObservabilityAuthor['weeks']
}
