import type { EditorPreview } from '../editor-state'
import { sectionAtLine, type OutlineItem } from '../outline'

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
