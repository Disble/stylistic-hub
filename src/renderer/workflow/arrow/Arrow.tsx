import { tokens } from '@fluentui/react-components'
import type { ArrowProps } from './arrow.types'

/** A thin arrow that says "then": decorative, since the list order already says it to assistive technology. */
export function Arrow({ direction = 'right', className }: ArrowProps) {
  const down = direction === 'down-dashed'
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width={down ? 12 : 28}
      height={down ? 36 : 12}
      viewBox={down ? '0 0 12 36' : '0 0 28 12'}
      fill="none"
      stroke={tokens.colorNeutralStroke1}
      strokeWidth="1.5"
    >
      {down ? (
        <>
          <path d="M6 0v29" strokeDasharray="4 4" />
          <path d="M1.5 24L6 29l4.5-5" />
        </>
      ) : (
        <>
          <path d="M2 6h21" />
          <path d="M18 1.5L23 6l-5 4.5" />
        </>
      )}
    </svg>
  )
}
