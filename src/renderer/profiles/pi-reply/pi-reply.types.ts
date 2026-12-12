import type { ReactNode } from 'react'

/** What a reply from Pi takes. */
export interface PiReplyProps {
  /** Pi's words; omit to show only the avatar and the children, as while Pi is reading. */
  text?: string
  /** Whether the reply is announced as a status. */
  status?: boolean
  /** What Pi did to get here (its stages), above its words. */
  activity?: ReactNode
  children?: ReactNode
}
