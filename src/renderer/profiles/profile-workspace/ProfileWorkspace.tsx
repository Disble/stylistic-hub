import { useMemo, useState } from 'react'
import { EditorColumn } from '../editor-column'
import type { RevealRequest } from '../markdown-editor'
import { extractOutline, firstRuleLine } from '../outline'
import { PiPanel } from '../pi-panel'
import { SectionIndex } from '../section-index'
import { usePiThread } from '../use-pi-thread'
import { useProfileDocument } from '../use-profile-document'
import { WorkspaceHeader } from '../workspace-header'
import { useStyles } from './profile-workspace.constants'
import { markedSections } from './profile-workspace.helpers'
import type { ProfileWorkspaceProps } from './profile-workspace.types'

/** One document's profile: the picker and the save controls on top, the section index, the editor and Pi's panel. */
export function ProfileWorkspace({
  documents,
  documentId,
  error,
  onSelect,
  onRename,
  onStored
}: ProfileWorkspaceProps) {
  const styles = useStyles()
  const profile = useProfileDocument(documentId, onStored)
  const pi = usePiThread(documentId, profile.text, profile.setText)
  const [mode, setMode] = useState<'live' | 'source'>('live')
  const [reveal, setReveal] = useState<RevealRequest>()

  const preview = pi.preview ?? profile.merge
  const shown = preview?.text ?? profile.text
  const outline = useMemo(() => extractOutline(shown), [shown])
  const marked = useMemo(() => markedSections(outline, preview), [outline, preview])
  const fresh = profile.loaded?.profile.updatedAt === null
  const placeholderLine = useMemo(() => (fresh ? firstRuleLine(shown) : undefined), [fresh, shown])
  const merging = profile.merge !== undefined && pi.preview === undefined

  return (
    <div className={styles.root}>
      <section className={styles.main}>
        <WorkspaceHeader
          picker={{ documents, selectedId: documentId, onSelect, onRename }}
          mode={mode}
          onModeChange={setMode}
          status={{ dirty: profile.dirty, saved: profile.saved, saving: profile.saving, merging }}
          onRevert={profile.revert}
          onSave={profile.save}
        />
        <div className={styles.body}>
          <SectionIndex
            outline={outline}
            marked={marked}
            onSelect={(item) => setReveal({ line: item.line, nonce: (reveal?.nonce ?? 0) + 1 })}
          />
          <EditorColumn
            error={profile.error ?? error}
            merging={merging}
            onKeepBoth={profile.keepBoth}
            fresh={fresh}
            ready={profile.loaded !== undefined}
            editor={{
              value: profile.text,
              onChange: profile.setText,
              mode,
              preview,
              placeholderLine,
              reveal,
              label: 'Profile'
            }}
          />
        </div>
      </section>
      <PiPanel pi={pi} fresh={fresh} disabled={profile.loaded === undefined} />
    </div>
  )
}
