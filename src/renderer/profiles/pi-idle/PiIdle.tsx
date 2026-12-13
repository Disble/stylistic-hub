import { Button } from '@fluentui/react-components'
import { SUGGESTIONS, useStyles } from './pi-idle.constants'
import type { PiIdleProps } from './pi-idle.types'

/** What the panel says before any request: a hint, and for a profile that exists, suggestions to start from. */
export function PiIdle({ fresh, busy, onSend }: PiIdleProps) {
  const styles = useStyles()
  if (fresh) {
    return (
      <p className={styles.hint}>
        Tell Pi how you write: the rules you follow, what you don’t want corrected. Pi drafts the first rules
        in the text for you to keep or undo.
      </p>
    )
  }
  return (
    <>
      <p className={styles.hint}>
        Ask Pi to change, explain or tidy this profile. It never saves on its own.
      </p>
      <div className={styles.chips}>
        {SUGGESTIONS.map(({ label, request }) => (
          <Button
            key={label}
            size="small"
            shape="circular"
            className={styles.chip}
            disabled={busy}
            onClick={() => onSend(request)}
          >
            {label}
          </Button>
        ))}
      </div>
    </>
  )
}
