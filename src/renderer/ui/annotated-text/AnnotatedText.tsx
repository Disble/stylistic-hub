import { mergeClasses } from '@fluentui/react-components'
import { MarkedText } from '../../datasets/marked-text'
import { paragraphsOf } from '../../datasets/recorded-parts'
import { useStyles } from './annotated-text.constants'
import type { AnnotatedTextProps } from './annotated-text.types'

/**
 * One recorded text panel: a head naming the context and its count, then each paragraph with its suggestions marked
 * in place, those the author decided shown when `decisions` is on and the selected suggestion outlined.
 */
export function AnnotatedText({
  part,
  title,
  caption,
  selectedId,
  decisions,
  className
}: AnnotatedTextProps) {
  const styles = useStyles()
  return (
    <section aria-label={title} className={mergeClasses(styles.panel, className)}>
      <div className={styles.head}>
        <span className={styles.title}>{title}</span> {caption}
      </div>
      <div className={styles.text}>
        {part &&
          paragraphsOf(part).map((paragraph, index) => (
            <MarkedText key={index} paragraph={paragraph} selectedId={selectedId} decisions={decisions} />
          ))}
      </div>
    </section>
  )
}
