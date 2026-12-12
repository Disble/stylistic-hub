import { createElement } from 'react'
import type { Components } from 'react-markdown'
import type { useStyles } from './pi-markdown.constants'

/** Props of an element react-markdown hands over, without the syntax node it adds, which is not an attribute. */
function withoutNode<T extends { node?: unknown }>(props: T): Omit<T, 'node'> {
  const { node, ...rest } = props
  void node
  return rest
}

/** The elements Pi's Markdown is drawn with, where the default is not enough. */
export function componentsFor(styles: ReturnType<typeof useStyles>): Components {
  return {
    // The hub window never navigates: the system browser opens the link (the window open handler of the main process).
    a: (props) => createElement('a', { ...withoutNode(props), target: '_blank', rel: 'noopener noreferrer' }),
    table: (props) =>
      createElement(
        'div',
        { className: styles.scroll },
        createElement('table', { ...withoutNode(props), className: styles.table })
      ),
    th: (props) => createElement('th', { ...withoutNode(props), className: `${styles.cell} ${styles.head}` }),
    td: (props) => createElement('td', { ...withoutNode(props), className: styles.cell })
  }
}
