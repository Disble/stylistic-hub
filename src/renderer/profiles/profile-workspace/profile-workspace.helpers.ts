import type { EditorPreview } from '../editor-state'
import { sectionAtLine, type OutlineItem } from '../outline'
import type { ProfileDocumentState } from '../use-profile-document'
import type { WorkspaceHeaderProps } from '../workspace-header'

/** The sections that hold a line of the preview, by id, with who changed them. */
export function markedSections(
  outline: OutlineItem[],
  preview: EditorPreview | undefined
): Record<string, 'pi' | 'analysis'> {
  const sections: Record<string, 'pi' | 'analysis'> = {}
  for (const line of preview?.lines ?? []) {
    const section = sectionAtLine(outline, line)
    if (section) sections[section.id] = preview?.tone ?? 'pi'
  }
  return sections
}

/**
 * What the header says about the save state. An open proposal counts as an unsaved change, as the design has it,
 * and an analysis' merge that awaits an answer is not one the user can save over.
 */
export function headerStatus(
  profile: Pick<ProfileDocumentState, 'dirty' | 'saved' | 'saving' | 'merge'>,
  proposing: boolean
): WorkspaceHeaderProps['status'] {
  const dirty = profile.dirty || proposing
  return {
    dirty,
    saved: profile.saved && !dirty,
    saving: profile.saving,
    merging: profile.merge !== undefined && !proposing
  }
}
