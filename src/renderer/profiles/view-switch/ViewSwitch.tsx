import { mergeClasses } from '@fluentui/react-components'
import { useStyles } from './view-switch.constants'
import type { ViewSwitchProps } from './view-switch.types'

/** The Live/Source switch: one group of two buttons, `aria-pressed` on the one in use. */
export function ViewSwitch({ mode, onChange }: ViewSwitchProps) {
  const styles = useStyles()
  return (
    <div role="group" aria-label="Editor view" className={styles.group}>
      {(['live', 'source'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={mode === option}
          className={mergeClasses(styles.option, mode === option && styles.pressed)}
          onClick={() => onChange(option)}
        >
          {option === 'live' ? 'Live' : 'Source'}
        </button>
      ))}
    </div>
  )
}
