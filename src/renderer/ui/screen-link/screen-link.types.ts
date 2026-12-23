/** What a link to another view needs. */
export interface ScreenLinkProps {
  /** Its words, without the `›`. */
  children: string
  onClick: () => void
  className?: string
}
