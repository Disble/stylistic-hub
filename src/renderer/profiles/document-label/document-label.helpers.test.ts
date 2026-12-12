import { describe, expect, it } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { documentFace, documentLabel } from './document-label.helpers'

/** A document with a stored profile unless `updatedAt` says otherwise. */
function doc(
  extra: Partial<ProfileDocument> = {},
  updatedAt: string | null = '2026-12-11T09:00:00Z'
): ProfileDocument {
  return {
    id: 'd1',
    title: 'La casa del río',
    genre: 'narrativa-literaria',
    profile: { markdown: '', updatedAt },
    ...extra
  }
}

/** Midday on the day of the default update. */
const NOW = new Date('2026-12-11T12:00:00Z')

describe('documentLabel', () => {
  it('shows the title, with the genre and when the profile was updated', () => {
    expect(documentLabel(doc(), NOW)).toEqual({ title: 'La casa del río', meta: 'Narrativa · updated today' })
  })

  it('falls back to the genre and the last update when the document has no title', () => {
    expect(documentLabel(doc({ title: null }), NOW)).toEqual({ title: 'Narrativa · updated today', meta: '' })
  })

  it('treats a blank title as none', () => {
    expect(documentLabel(doc({ title: '  ' }), NOW).title).toBe('Narrativa · updated today')
  })

  it('says nothing was learned yet for a profile never written', () => {
    expect(documentLabel(doc({ genre: 'general' }, null), NOW).meta).toBe('General · nothing learned yet')
  })

  it('names yesterday and older days by date', () => {
    expect(documentLabel(doc({}, '2026-12-10T09:00:00Z'), NOW).meta).toBe('Narrativa · updated yesterday')
    expect(documentLabel(doc({}, '2026-11-02T09:00:00Z'), NOW).meta).toBe('Narrativa · updated 2 Nov 2026')
  })
})

describe('documentFace', () => {
  it('splits a titled document into its title and its genre and update', () => {
    expect(documentFace(doc(), NOW)).toEqual({ title: 'La casa del río', meta: 'Narrativa · updated today' })
  })

  it('calls a document without a title "Untitled document", and keeps the meta apart', () => {
    expect(documentFace(doc({ title: ' ', genre: 'general' }, null), NOW)).toEqual({
      title: 'Untitled document',
      meta: 'General · nothing learned yet'
    })
  })
})
