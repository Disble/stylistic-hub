import { Text } from '@fluentui/react-components'
import { MARK, useStyles } from './server-waiting.constants'
import type { ServerWaitingProps } from './server-waiting.types'

/**
 * The hub's waiting state while its local server starts: the Stylistic quill writing a line on its page, in a
 * loop, over what the hub is waiting for. Centered in the screen surface; the mark is decoration, the label is
 * the status assistive technology reads.
 */
export function ServerWaiting({ label }: ServerWaitingProps) {
  const styles = useStyles()
  return (
    <div role="status" className={styles.root}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 96 96" className={styles.mark}>
        <defs>
          <linearGradient
            id="server-waiting-quill"
            x1="82"
            y1="10"
            x2="34"
            y2="70"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor={MARK.quillTip} />
            <stop offset="0.45" stopColor={MARK.quill} />
            <stop offset="1" stopColor={MARK.quillNib} />
          </linearGradient>
        </defs>
        <path
          d="M22 22h30l10 10v40a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4zM52 22v8a2 2 0 0 0 2 2h8"
          fill="none"
          stroke={MARK.page}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          className={styles.ink}
          pathLength={1}
          d="M30 78c9 4 18-4 27 0s17 2 25-3"
          fill="none"
          stroke={MARK.ink}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g className={styles.quill}>
          <path d="M34 70C36 48 54 22 82 10c-2 24-18 46-44 58z" fill="url(#server-waiting-quill)" />
          <path
            d="M36 68C50 50 62 34 80 12M58 43l7-1M49 54l6-1"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path d="M35 69l-5 8" stroke={MARK.quillTip} strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <path className={styles.sparkle} d="M20 74q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7z" fill={MARK.sparkle} />
        <path d="M13 66q.6 2.4 3 3-2.4.6-3 3-.6-2.4-3-3 2.4-.6 3-3z" fill={MARK.quill} />
      </svg>
      <Text className={styles.label}>{label}</Text>
    </div>
  )
}
