import { Button, Input } from '@fluentui/react-components'
import { ArrowDown16Regular, ArrowUp16Regular, Dismiss16Regular } from '@fluentui/react-icons'
import type { KeyboardEvent } from 'react'
import { HIGHLIGHT_CSS } from '../use-find'
import { FIND_LABELS, useStyles } from './find-box.constants'
import type { FindBoxProps } from './find-box.types'

/**
 * The box Ctrl+F opens over the text blocks: what to look for, how many matches there are and which one the author
 * is at. Enter goes to the next match, Shift+Enter to the previous one and Escape closes the box.
 */
export function FindBox({ find }: FindBoxProps) {
  const styles = useStyles()
  const { query, total, current } = find
  const count = query === '' ? '' : total === 0 ? FIND_LABELS.none : `${current} of ${total}`
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      find.step(event.shiftKey ? -1 : 1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      find.close()
    }
  }

  return (
    <div role="search" className={styles.box}>
      <style>{HIGHLIGHT_CSS}</style>
      <Input
        input={{ ref: find.field }}
        className={styles.field}
        size="small"
        aria-label={FIND_LABELS.field}
        value={query}
        onChange={(_event, data) => find.setQuery(data.value)}
        onKeyDown={onKeyDown}
      />
      <span role="status" className={styles.count}>
        {count}
      </span>
      <Button
        size="small"
        appearance="subtle"
        icon={<ArrowUp16Regular />}
        aria-label={FIND_LABELS.previous}
        onClick={() => find.step(-1)}
      />
      <Button
        size="small"
        appearance="subtle"
        icon={<ArrowDown16Regular />}
        aria-label={FIND_LABELS.next}
        onClick={() => find.step(1)}
      />
      <Button
        size="small"
        appearance="subtle"
        icon={<Dismiss16Regular />}
        aria-label={FIND_LABELS.close}
        onClick={find.close}
      />
    </div>
  )
}
