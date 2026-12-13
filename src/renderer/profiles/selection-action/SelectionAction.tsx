import { Sparkle16Regular } from '@fluentui/react-icons'
import { useStyles } from './selection-action.constants'
import type { SelectionActionProps } from './selection-action.types'

/**
 * A small action next to the selected text that offers it to Pi as a quote. It never takes the focus from
 * the editor when pressed, so the selection stays; it can still be reached with the keyboard.
 */
export function SelectionAction({ x, y, onAsk }: SelectionActionProps) {
  const styles = useStyles()
  return (
    <button
      type="button"
      className={styles.action}
      style={{ left: x, top: y }}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onAsk}
    >
      <Sparkle16Regular aria-hidden />
      Ask Pi
    </button>
  )
}
