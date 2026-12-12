import { useStyles } from './pi-request.constants'
import type { PiRequestProps } from './pi-request.types'

/** What the user asked Pi, with the part of the profile it quotes above the words. */
export function PiRequest({ request, quote }: PiRequestProps) {
  const styles = useStyles()
  return (
    <div className={styles.request}>
      {quote && <blockquote className={styles.quote}>{quote}</blockquote>}
      {request}
    </div>
  )
}
