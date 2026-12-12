import Markdown from 'react-markdown'
import { PLUGINS, useStyles } from './pi-markdown.constants'
import { componentsFor } from './pi-markdown.helpers'
import type { PiMarkdownProps } from './pi-markdown.types'

/**
 * Pi's words as the Markdown they are written in. HTML in the text is shown, never rendered, and a link with a
 * scheme that is not http(s), mailto or tel is not a link; `COMPONENTS` sends links to the system browser.
 */
export function PiMarkdown({ text }: PiMarkdownProps) {
  const styles = useStyles()
  return (
    <div className={styles.markdown}>
      <Markdown remarkPlugins={PLUGINS} components={componentsFor(styles)}>
        {text}
      </Markdown>
    </div>
  )
}
