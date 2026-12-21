import { Link, mergeClasses } from '@fluentui/react-components'
import { useState } from 'react'
import { WHOLE_PROMPT, useStyles } from './planned-tests.constants'
import { groupTitle, lineText, whereLine } from './planned-tests.helpers'
import { WholePrompt } from './WholePrompt'
import type { ChangeGroupProps } from './planned-tests.types'

/**
 * The changes a test makes to one text of one step: each with the lines it changes and one line of context, at every
 * place the recorded text holds it, and the way to the whole recorded text. A change the record does not place shows
 * the text it replaces and its replacement, unnumbered, and says so.
 */
export function ChangeGroupView({ group }: ChangeGroupProps) {
  const styles = useStyles()
  const [opened, setOpened] = useState<number>()
  const [open, setOpen] = useState(false)
  const title = groupTitle(group)
  const versionText = group.version && group.where ? `prompt ${group.version}` : undefined
  const versionAt = versionText ? title.indexOf(versionText) : -1
  const shown = group.changes.find(({ number }) => number === opened)
  return (
    <div role="group" aria-label={title} className={styles.group}>
      <div className={styles.groupTitle}>
        {versionText && versionAt >= 0 ? (
          <>
            {title.slice(0, versionAt + 'prompt '.length)}
            <code className={styles.code}>{group.version}</code>
            {title.slice(versionAt + versionText.length)}
          </>
        ) : (
          title
        )}
      </div>
      {group.changes.map((change) => (
        <div key={change.number} className={styles.change}>
          <div className={styles.changeHead}>
            <span>
              <span className={styles.name}>Change {change.number}</span>
              {group.located !== false && (
                <>
                  {' '}
                  <span className={styles.quiet}>{whereLine(change)}</span>
                </>
              )}
            </span>
            {change.text !== null && (
              <Link
                as="button"
                className={styles.whole}
                aria-label={`${WHOLE_PROMPT} of change ${change.number}`}
                onClick={() => {
                  setOpened(change.number)
                  setOpen(true)
                }}
              >
                {WHOLE_PROMPT}
              </Link>
            )}
          </div>
          {change.places.map((place) => (
            <ul
              key={place.at}
              aria-label={`Change ${change.number}, lines ${place.first}–${place.last}`}
              className={styles.lines}
            >
              {place.lines.map((line, index) => (
                <li key={index} className={mergeClasses(styles.line, styles[line.kind])}>
                  {lineText(line)}
                </li>
              ))}
            </ul>
          ))}
          {change.places.length === 0 && (
            <ul aria-label={`Change ${change.number}`} className={styles.lines}>
              <li className={mergeClasses(styles.line, styles.removed)}>− {change.edit.old}</li>
              <li className={mergeClasses(styles.line, styles.added)}>+ {change.edit.new}</li>
            </ul>
          )}
        </div>
      ))}
      {shown?.text != null && (
        <WholePrompt
          group={group}
          change={shown}
          text={shown.text}
          open={open}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}
