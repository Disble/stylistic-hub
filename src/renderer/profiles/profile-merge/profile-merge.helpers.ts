import { diffArrays } from 'diff'
import { diff3Merge } from 'node-diff3'

/** Three-way merge by lines (`base` is what the editor loaded). Where both sides changed the same lines, mine is kept and then theirs, so nothing is lost. */
export function mergeKeepBoth(base: string, mine: string, theirs: string): string {
  const regions = diff3Merge(mine.split('\n'), base.split('\n'), theirs.split('\n'), {
    excludeFalseConflicts: true
  })
  return regions
    .flatMap((region) => (region.ok ? region.ok : [...region.conflict.a, ...region.conflict.b]))
    .join('\n')
}

/** The lines the analysis added or rewrote: those of `theirs` that `base` did not have. */
export function analysisLines(base: string, theirs: string): string[] {
  return diffArrays(base.split('\n'), theirs.split('\n')).flatMap((part) => (part.added ? part.value : []))
}

/** The zero-based lines of `text` equal to one of `lines`. */
export function linesIn(text: string, lines: string[]): number[] {
  const wanted = new Set(lines)
  return text.split('\n').flatMap((line, index) => (wanted.has(line) ? [index] : []))
}

/** True when the stored profile was written after the editor loaded it (an analysis, or another save). */
export function hasStoredChange(loadedUpdatedAt: string | null, storedUpdatedAt: string | null): boolean {
  if (storedUpdatedAt === null) return false
  return loadedUpdatedAt === null || Date.parse(storedUpdatedAt) > Date.parse(loadedUpdatedAt)
}
