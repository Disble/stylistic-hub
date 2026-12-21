import { builtDocument } from '../built-document'
import { useStyles } from './canvas-card.constants'
import type { KindBodyProps } from './canvas-card.types'

/**
 * A view the agent wrote, in a frame that can do nothing: an empty `sandbox` gives it no scripts, no forms, no popups,
 * no navigation of the hub and no access to its page, and the document's own policy gives it no network.
 */
export function BuiltBody({ card }: KindBodyProps<'built'>) {
  const styles = useStyles()
  return (
    <iframe
      className={styles.frame}
      title={card.data.title}
      sandbox=""
      srcDoc={builtDocument(card.data.html)}
    />
  )
}
