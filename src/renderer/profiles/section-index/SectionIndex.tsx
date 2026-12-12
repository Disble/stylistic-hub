import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './section-index.constants'
import type { SectionIndexProps } from './section-index.types'

/**
 * The profile's sections as an outline: picking one scrolls the editor to it, the one in view is marked,
 * and a coloured dot flags the sections Pi or an analysis changed.
 */
export function SectionIndex({ outline, marked, activeId, onSelect }: SectionIndexProps) {
  const styles = useStyles()
  const tones = new Set(Object.values(marked))

  return (
    <nav aria-label="Sections" className={styles.root}>
      <h2 className={styles.heading}>Sections</h2>
      {outline.map((item, at) => {
        const tone = marked[item.id]
        // A section that holds subsections counts nothing itself; the others show their rules, even none.
        const parent = item.level === 1 && outline[at + 1]?.level === 2
        const current = item.id === activeId
        return (
          <button
            key={item.id}
            type="button"
            aria-current={current ? 'location' : undefined}
            className={mergeClasses(
              styles.item,
              item.level === 2 && styles.nested,
              current && styles.current
            )}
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
              {!parent && <span className={styles.count}>{item.rules}</span>}
            </span>
          </button>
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
