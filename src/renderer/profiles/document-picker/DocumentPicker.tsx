import { Button, Input } from '@fluentui/react-components'
import { Edit16Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { documentFace, documentLabel } from '../document-label'
import { useStyles } from './document-picker.constants'
import type { DocumentPickerProps } from './document-picker.types'

/** Chooses the document whose profile is shown, and renames it in place. */
export function DocumentPicker({ documents, selectedId, onSelect, onRename }: DocumentPickerProps) {
  const styles = useStyles()
  const [draft, setDraft] = useState<string>()
  const selected = documents.find((document) => document.id === selectedId)

  const commit = () => {
    if (draft === undefined || !selected) return
    const title = draft.trim()
    setDraft(undefined)
    if (title !== (selected.title ?? '')) void onRename(selected.id, title === '' ? null : title)
  }

  if (draft !== undefined) {
    return (
      <div className={styles.root}>
        <Input
          aria-label="Document title"
          className={styles.title}
          autoFocus
          value={draft}
          onChange={(_event, data) => setDraft(data.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commit()
            if (event.key === 'Escape') setDraft(undefined)
          }}
        />
      </div>
    )
  }

  const label = selected ? documentFace(selected) : undefined
  return (
    <div className={styles.root}>
      {/* The design's picker is drawn here; the native select over it opens the list and keeps the keyboard and screen reader behaviour. */}
      <div className={styles.field}>
        <span aria-hidden className={styles.face}>
          <span>{label?.title}</span>
          <span className={styles.meta}>
            {label?.meta}
            <svg aria-hidden viewBox="0 0 24 24" className={styles.chevron}>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </span>
        <select
          aria-label="Document"
          className={styles.native}
          value={selectedId}
          onChange={(event) => onSelect(event.target.value)}
        >
          {documents.map((document) => {
            const { title, meta } = documentLabel(document)
            return (
              <option key={document.id} value={document.id}>
                {meta ? `${title} · ${meta}` : title}
              </option>
            )
          })}
        </select>
      </div>
      <Button
        appearance="subtle"
        icon={<Edit16Regular />}
        aria-label="Rename document"
        onClick={() => setDraft(selected?.title ?? '')}
      />
    </div>
  )
}
