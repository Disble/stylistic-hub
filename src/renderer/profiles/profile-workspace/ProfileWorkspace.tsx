import { useMemo, useState } from 'react'
import { EditorColumn } from '../editor-column'
import { extractOutline, firstRuleLine } from '../outline'
import { PiPanel } from '../pi-panel'
import { SectionIndex } from '../section-index'
import { usePiThread } from '../use-pi-thread'
import { useProfileDocument } from '../use-profile-document'
import { useSectionNav } from '../use-section-nav'
import { WorkspaceHeader } from '../workspace-header'
import { useStyles } from './profile-workspace.constants'
import { headerStatus, markedSections } from './profile-workspace.helpers'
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
  const pi = usePiThread(documentId, profile.loaded ? profile.text : undefined, profile.setText)
  const [mode, setMode] = useState<'live' | 'source'>('live')

  const preview = pi.preview ?? profile.merge
  const shown = preview?.text ?? profile.text
  const outline = useMemo(() => extractOutline(shown), [shown])
  const marked = useMemo(() => markedSections(outline, preview), [outline, preview])
  const fresh = profile.loaded?.profile.updatedAt === null
  const placeholderLine = useMemo(() => (fresh ? firstRuleLine(shown) : undefined), [fresh, shown])
  const nav = useSectionNav(outline)
  const revert = () => {
    profile.revert()
    if (pi.preview) pi.undo()
  }

  return (
    <div className={styles.root}>
      <section className={styles.main}>
        <WorkspaceHeader
          picker={{ documents, selectedId: documentId, onSelect, onRename }}
          mode={mode}
          onModeChange={setMode}
          status={headerStatus(profile, pi.preview !== undefined)}
          onRevert={revert}
          onSave={profile.save}
        />
        <div className={styles.body}>
          <SectionIndex outline={outline} marked={marked} activeId={nav.active?.id} onSelect={nav.select} />
          <EditorColumn
            error={profile.error ?? error}
            merging={profile.merge !== undefined && pi.preview === undefined}
            onKeepBoth={profile.keepBoth}
            fresh={fresh}
            ready={profile.loaded !== undefined}
            editor={{
              value: profile.text,
              onChange: profile.setText,
              mode,
              preview,
              placeholderLine,
              reveal: nav.reveal,
              label: 'Profile',
              onQuote: pi.addQuote,
              onTopLine: nav.setTopLine
            }}
          />
        </div>
      </section>
      <PiPanel pi={pi} fresh={fresh} disabled={profile.loaded === undefined} />
    </div>
  )
}
