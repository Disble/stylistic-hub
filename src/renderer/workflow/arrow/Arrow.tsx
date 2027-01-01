import { useId } from 'react'
import { ARROW_COLOR } from './arrow.constants'
import type { ArrowProps } from './arrow.types'

/** A thin arrow that says "then": decorative, since the list order already says it to assistive technology. */
export function Arrow({ direction = 'right', className }: ArrowProps) {
  const headId = `arrow-head-${useId()}`
  if (direction === 'down-dashed') {
    return (
      <svg
        aria-hidden="true"
        focusable="false"
        className={className}
        width="12"
        height="100%"
        fill="none"
        stroke={ARROW_COLOR}
        strokeWidth="1.5"
      >
        <defs>
          <marker
            id={headId}
            viewBox="0 0 12 6"
            markerWidth="12"
            markerHeight="6"
            refX="6"
            refY="6"
            orient="0"
            markerUnits="userSpaceOnUse"
          >
            <path d="M1.5 0.75L6 5.25l4.5-4.5" fill="none" stroke={ARROW_COLOR} strokeWidth="1.5" />
          </marker>
        </defs>
        <line x1="6" y1="0" x2="6" y2="100%" strokeDasharray="4 4" markerEnd={`url(#${headId})`} />
      </svg>
    )
  }
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width="28"
      height="12"
      viewBox="0 0 28 12"
      fill="none"
      stroke={ARROW_COLOR}
      strokeWidth="1.5"
    >
      <path d="M2 6h21" />
      <path d="M18 1.5L23 6l-5 4.5" />
    </svg>
  )
}
