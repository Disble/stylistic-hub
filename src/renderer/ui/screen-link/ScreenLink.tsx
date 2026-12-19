import { Link } from '@fluentui/react-components'
import type { ScreenLinkProps } from './screen-link.types'

/** A link that opens another view or screen: its words, then a `›` that screen readers skip. */
export function ScreenLink({ children, onClick, className }: ScreenLinkProps) {
  return (
    <Link as="button" className={className} onClick={onClick}>
      {children} <span aria-hidden="true">›</span>
    </Link>
  )
}
