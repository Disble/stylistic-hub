import { CARD_TAG, CARD_TITLES, useStyles } from './canvas-card.constants'
import type { CanvasCardViewProps } from './canvas-card.types'
import { CardBody } from './CardBody'

/** One card on the canvas, in the frame every card shares: its title, the tag that says the hub drew it, and its body. */
export function CanvasCardView({ card, context }: CanvasCardViewProps) {
  const styles = useStyles()
  const title = CARD_TITLES[card.kind]
  return (
    <section
      aria-label={title}
      className={styles.card}
      style={{ left: card.x, top: card.y, width: card.w, minHeight: card.h }}
    >
      <div className={styles.head}>
        <span className={styles.title}>{title}</span>
        <span className={styles.tag}>{CARD_TAG}</span>
      </div>
      <div className={styles.body}>
        <CardBody card={card} context={context} />
      </div>
    </section>
  )
}
