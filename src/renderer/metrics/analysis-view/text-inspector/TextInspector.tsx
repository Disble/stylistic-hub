import { useMemo, useState } from 'react'
import { MarkedLegend } from '../../../datasets/marked-legend'
import { PartPicker } from '../../../datasets/part-picker'
import { partsOf } from '../../../datasets/recorded-parts'
import { AnnotatedText } from '../../../ui/annotated-text'
import { useAnalysisViewStyles } from '../analysis-view.constants'
import { NO_PARTS, NO_TEXT, useStyles } from './text-inspector.constants'
import type { TextInspectorProps } from './text-inspector.types'

/**
 * The stored text of one analysis as Metrics draws it: the parts the record holds, the open one named, and the text
 * with its suggestions marked in place and the author's decisions after each. There is no replay here: only what
 * the analysis recorded, or why it holds no text.
 */
export function TextInspector({ detail }: TextInspectorProps) {
  const styles = useStyles()
  const view = useAnalysisViewStyles()
  const parts = useMemo(() => partsOf(detail), [detail])
  const [picked, setPicked] = useState<string>()
  const part = parts.find((entry) => entry.key === picked) ?? parts[0]
  if (!part) return <p className={view.empty}>{NO_PARTS}</p>
  return (
    <div className={view.body}>
      <PartPicker parts={parts} selectedKey={part.key} onSelect={setPicked} />
      {part.text ? (
        <>
          <div className={styles.card}>
            <AnnotatedText
              part={part}
              title={`Text of ${part.label.toLowerCase()}`}
              caption={`· recorded analysis · ${part.suggestions.length} suggestions`}
              decisions
            />
          </div>
          <MarkedLegend />
        </>
      ) : (
        <p className={view.line}>{NO_TEXT}</p>
      )}
    </div>
  )
}
