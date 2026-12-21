import { CANNOT_TELL, useStyles } from './result-page.constants'

/** What no test tells, said under every result. */
export function CannotTell() {
  const styles = useStyles()
  return (
    <section aria-label="What this test cannot tell you" className={styles.cannot}>
      <h2 className={styles.heading}>What this test cannot tell you</h2>
      <ul className={styles.bullets}>
        {CANNOT_TELL.map(([name, text]) => (
          <li key={name}>
            <strong>{name}</strong> {text}
          </li>
        ))}
      </ul>
    </section>
  )
}
