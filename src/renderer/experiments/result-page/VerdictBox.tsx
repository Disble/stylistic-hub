import { mergeClasses, tokens } from '@fluentui/react-components'
import {
  CheckmarkCircle32Filled,
  Circle32Regular,
  DismissCircle32Filled,
  Warning32Filled
} from '@fluentui/react-icons'
import { useStyles } from './result-page.constants'
import type { VerdictBoxProps } from './result-page.types'

/** The box that opens a result: the verdict in a sentence, in the color of how it reads, with what backs it under it. */
export function VerdictBox({ verdict, children }: VerdictBoxProps) {
  const styles = useStyles()
  const icons = {
    good: <CheckmarkCircle32Filled color={tokens.colorPaletteGreenForeground1} />,
    doubtful: <Warning32Filled color={tokens.colorPaletteMarigoldForeground1} />,
    bad: <DismissCircle32Filled color={tokens.colorPaletteRedForeground1} />,
    plain: <Circle32Regular />
  }
  return (
    <section aria-label="Verdict" className={mergeClasses(styles.verdict, styles[verdict.tone])}>
      <div className={styles.verdictHead}>
        <span className={styles.verdictIcon}>{icons[verdict.tone]}</span>
        <span>{verdict.sentence}</span>
      </div>
      {children}
    </section>
  )
}
