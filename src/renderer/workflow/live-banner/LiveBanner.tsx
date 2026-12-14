import { KEEP_WRITING, UNTITLED, useStyles } from './live-banner.constants'
import type { LiveBannerProps } from './live-banner.types'

/** Says that an analysis is running, which document, and which section it is in. */
export function LiveBanner({ live }: LiveBannerProps) {
  const styles = useStyles()
  const { title, section } = live
  return (
    <div role="status" className={styles.banner}>
      <svg
        aria-hidden
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        className={styles.icon}
      >
        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      </svg>
      <span>
        <b className={styles.title}>{title === null ? `Analyzing ${UNTITLED}` : `Analyzing “${title}”`}</b>
        {` · section ${section.k} of ${section.n}. ${KEEP_WRITING}`}
      </span>
    </div>
  )
}
