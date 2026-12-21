import { Button, mergeClasses } from '@fluentui/react-components'
import { Comment16Regular } from '@fluentui/react-icons'
import { useStyles } from './canvas-card.constants'
import { tagOf, titleOf } from './canvas-card.helpers'
import type { CanvasCardViewProps } from './canvas-card.types'
import { CardBody } from './CardBody'
import { CommentBox } from './CommentBox'

/**
 * One card of the experiment, in the frame every card shares, whoever drew it: its title, the tag that says who did
 * (the hub, or a view the agent built) and its body. On the canvas it stands at its stored place and size; in the list
 * it sits in the flow. The button in its header opens the box where the user comments on it.
 */
export function CanvasCardView({
  card,
  context,
  selected,
  onSelect,
  layout = 'canvas'
}: CanvasCardViewProps) {
  const styles = useStyles()
  const title = titleOf(card)
  const inList = layout === 'list'
  return (
    <div
      className={inList ? styles.listPlace : styles.place}
      style={inList ? undefined : { left: card.x, top: card.y, width: card.w }}
    >
      <section
        aria-label={title}
        className={mergeClasses(styles.card, selected && styles.selected)}
        style={inList ? undefined : { minHeight: card.h }}
      >
        <div className={styles.head}>
          <span className={styles.title}>{title}</span>
          <span className={styles.tools}>
            <span className={styles.tag}>{tagOf(card)}</span>
            <Button
              size="small"
              appearance="subtle"
              icon={<Comment16Regular />}
              aria-label={`Comment on ${title}`}
              aria-pressed={selected}
              onClick={() => onSelect(!selected)}
            />
          </span>
        </div>
        <div className={styles.body}>
          <CardBody card={card} context={context} />
        </div>
      </section>
      {selected && (
        <CommentBox
          title={title}
          comment={card.comment}
          inFlow={inList}
          onSend={(comment) => {
            context.onComment(card.id, comment)
            onSelect(false)
          }}
          onCancel={() => onSelect(false)}
        />
      )}
    </div>
  )
}
