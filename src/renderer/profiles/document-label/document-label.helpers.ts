import type { ProfileDocument } from '../../../shared/bridge'
import { GENRE_NAMES, MONTHS, UNTITLED } from './document-label.constants'
import type { DocumentLabel } from './document-label.types'

/** Whole days between the calendar day of `date` and that of `now`. */
function daysBetween(date: Date, now: Date): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.round((day(now) - day(date)) / 86_400_000)
}

/** "genre · updated today": what the profile holds and when it was last written. */
function profileMeta(document: ProfileDocument, now: Date): string {
  const genre = GENRE_NAMES[document.genre]
  const { updatedAt } = document.profile
  if (updatedAt === null) return `${genre} · nothing learned yet`
  const date = new Date(updatedAt)
  const days = daysBetween(date, now)
  if (days <= 0) return `${genre} · updated today`
  if (days === 1) return `${genre} · updated yesterday`
  return `${genre} · updated ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** How the picker shows the open document: its title (or "Untitled document") on the left, its genre and last update on the right. */
export function documentFace(document: ProfileDocument, now: Date = new Date()): DocumentLabel {
  return { title: document.title?.trim() || UNTITLED, meta: profileMeta(document, now) }
}

/** The picker's name for a document: its title, or its genre and last update when it has none. */
export function documentLabel(document: ProfileDocument, now: Date = new Date()): DocumentLabel {
  const meta = profileMeta(document, now)
  const title = document.title?.trim()
  return title ? { title, meta } : { title: meta, meta: '' }
}
