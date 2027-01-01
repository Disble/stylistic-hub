import { LineChart } from '@fluentui/react-charts'
import { useMemo } from 'react'
import { CHART_COLORS } from '../../chart-palette'
import { formatLocalDay } from '../../format'
import { ChartTooltip, axisTop } from '../../metrics-chart'
import { EMPTY_TEXT } from '../author-charts.constants'
import { ChartFrame } from '../chart-frame'
import {
  WORDS_AXIS_STEPS,
  WORDS_HEIGHT,
  WORDS_INTERVALS,
  WORDS_LEGEND,
  WORDS_MARGINS,
  WORDS_TEXT
} from './suggestions-per-words.constants'
import { analysisBar, dateTicks, linePoints, wordsCaption } from './suggestions-per-words.helpers'
import type { SuggestionsPerWordsProps } from './suggestions-per-words.types'

/** The suggestions per 1,000 words of text of each analysis, as one point each along a line. */
export function SuggestionsPerWords({ analyses, headline, previous, against }: SuggestionsPerWordsProps) {
  const points = useMemo(() => linePoints(analyses), [analyses])
  const top = axisTop(Math.max(...points.map((point) => point.y)), WORDS_AXIS_STEPS, WORDS_INTERVALS)
  const hasData = analyses.length > 0
  return (
    <ChartFrame
      text={WORDS_TEXT}
      caption={wordsCaption({ headline, previous, against })}
      legend={WORDS_LEGEND}
      height={WORDS_HEIGHT}
      hasData={hasData}
      emptyText={EMPTY_TEXT.analyses}
    >
      {hasData && (
        <LineChart
          data={{
            lineChartData: [
              {
                legend: WORDS_LEGEND[0]?.name ?? '',
                data: points,
                color: CHART_COLORS.brand,
                hideNonActiveDots: false,
                lineOptions: { strokeWidth: 2 }
              }
            ]
          }}
          margins={WORDS_MARGINS}
          hideLegend
          yMinValue={0}
          yMaxValue={top}
          yAxisTickCount={WORDS_INTERVALS}
          yAxisTitle={WORDS_TEXT.yAxis}
          tickValues={dateTicks(analyses)}
          tickFormat={(value) => formatLocalDay((value as Date).toISOString())}
          onRenderCalloutPerStack={(point) => {
            const bar = point && analysisBar(analyses, new Date(point.x).getTime())
            return bar ? <ChartTooltip measure="count" bar={bar} /> : null
          }}
        />
      )}
    </ChartFrame>
  )
}
