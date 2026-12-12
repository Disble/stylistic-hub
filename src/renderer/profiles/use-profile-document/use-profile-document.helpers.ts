import type { ProfileDocument } from '../../../shared/bridge'
import type { EditorPreview } from '../editor-state'
import { analysisLines, linesIn, mergeKeepBoth } from '../profile-merge'
import { ANALYSIS_TAG } from './use-profile-document.constants'

/** The edits merged with the text an analysis wrote, with the analysis' lines tagged; undefined when none wrote. */
export function buildMerge(
  loaded: ProfileDocument | undefined,
  newer: ProfileDocument | undefined,
  text: string
): EditorPreview | undefined {
  if (!loaded || !newer) return undefined
  const base = loaded.profile.markdown
  const merged = mergeKeepBoth(base, text, newer.profile.markdown)
  const lines = linesIn(merged, analysisLines(base, newer.profile.markdown))
  return { text: merged, marks: [], lines, tag: ANALYSIS_TAG, tone: 'analysis' }
}

/** What the editor shows of its state: unsaved edits, the saved confirmation (until the next edit) and the failure to report. */
export function describeState(
  loaded: ProfileDocument | undefined,
  newer: ProfileDocument | undefined,
  text: string,
  saved: boolean,
  errors: [string | undefined, string | undefined]
): { dirty: boolean; saved: boolean; error: string | undefined } {
  const dirty = loaded !== undefined && (newer !== undefined || text !== loaded.profile.markdown)
  return { dirty, saved: saved && !dirty, error: errors[0] ?? errors[1] }
}
