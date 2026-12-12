import { Button, mergeClasses } from '@fluentui/react-components'
import { useStyles } from './section-index.constants'
import type { SectionIndexProps } from './section-index.types'

/** The profile's sections as an outline: picking one scrolls the editor to it, and a coloured dot flags the sections Pi or an analysis changed. */
export function SectionIndex({ outline, marked, onSelect }: SectionIndexProps) {
  const styles = useStyles()
  const tones = new Set(Object.values(marked))

  return (
    <nav aria-label="Sections" className={styles.root}>
      <h2 className={styles.heading}>Sections</h2>
      {outline.map((item) => {
        const tone = marked[item.id]
        return (
          <Button
            key={item.id}
            appearance="subtle"
            className={mergeClasses(styles.item, item.level === 2 && styles.nested)}
            onClick={() => onSelect(item)}
          >
            {item.title}
            <span className={styles.tail}>
              {tone && <span aria-hidden className={mergeClasses(styles.dot, styles[tone])} />}
              {tone && (
                <span className={styles.hidden}>
                  {tone === 'pi' ? ', changed by Pi' : ', changed by an analysis'}
                </span>
              )}
              {item.rules > 0 && item.rules}
            </span>
          </Button>
        )
      })}
      {tones.has('pi') && (
        <p className={styles.legend}>
          <span aria-hidden className={mergeClasses(styles.dot, styles.pi)} />
          Pi changed this section
        </p>
      )}
      {tones.has('analysis') && (
        <p className={styles.legend}>
          <span aria-hidden className={mergeClasses(styles.dot, styles.analysis)} />
          Changed since you opened it
        </p>
      )}
    </nav>
  )
}
