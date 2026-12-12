import { Button, Input, Select } from '@fluentui/react-components'
import { Edit16Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { documentLabel } from '../document-label'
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

  return (
    <div className={styles.root}>
      <Select
        aria-label="Document"
        className={styles.select}
        value={selectedId}
        onChange={(_event, data) => onSelect(data.value)}
      >
        {documents.map((document) => {
          const { title, meta } = documentLabel(document)
          return (
            <option key={document.id} value={document.id}>
              {meta ? `${title} · ${meta}` : title}
            </option>
          )
        })}
      </Select>
      <Button
        appearance="subtle"
        icon={<Edit16Regular />}
        aria-label="Rename document"
        onClick={() => setDraft(selected?.title ?? '')}
      />
    </div>
  )
}
