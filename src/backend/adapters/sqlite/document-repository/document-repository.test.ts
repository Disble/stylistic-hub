import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { INITIAL_STYLE_PROFILE } from '../../../profile/document-context'
import { openDatabase } from '../database'
import { SqliteDocumentRepository } from './document-repository'

/** Fresh folder for each test's database file. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-docs-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** Opens the repository on this test's database file. */
function open() {
  const db = openDatabase(join(dir, 'stylistic.db'))
  return { db, repository: new SqliteDocumentRepository(db) }
}

/** A document key as the add-in sends it. */
const KEY = '6f0c1a52-3d8e-4b6f-9a51-2c7d8e9f0a1b'

describe('SqliteDocumentRepository', () => {
  it('creates an unknown document with the defaults and the initial profile template', () => {
    const { db, repository } = open()

    expect(repository.resolve({ documentKey: KEY })).toEqual({
      documentKey: KEY,
      title: null,
      genre: 'general',
      processingConfig: { chunking: { mode: 'default' } },
      profileMarkdown: INITIAL_STYLE_PROFILE
    })
    db.close()
  })

  it('returns the same document on later calls and only overwrites what is given', () => {
    const { db, repository } = open()
    repository.resolve({ documentKey: KEY, title: 'Novela', genre: 'narrativa-literaria' })

    const again = repository.resolve({ documentKey: KEY })
    const retitled = repository.resolve({ documentKey: KEY, title: 'Novela, segunda parte' })

    expect(again.title).toBe('Novela')
    expect(again.genre).toBe('narrativa-literaria')
    expect(retitled.title).toBe('Novela, segunda parte')
    expect(retitled.genre).toBe('narrativa-literaria')
    db.close()
  })

  it('stores the processing configuration as given', () => {
    const { db, repository } = open()
    const processingConfig = { chunking: { mode: 'paragraph', size: 3 } }

    repository.resolve({ documentKey: KEY, processingConfig })

    expect(repository.resolve({ documentKey: KEY }).processingConfig).toEqual(processingConfig)
    db.close()
  })

  it('persists a profile update across restarts', () => {
    const first = open()
    first.repository.resolve({ documentKey: KEY })
    first.repository.updateStyleProfile(KEY, '# Updated profile')
    first.db.close()

    const second = open()

    expect(second.repository.resolve({ documentKey: KEY }).profileMarkdown).toBe('# Updated profile')
    second.db.close()
  })

  it('keeps documents apart', () => {
    const { db, repository } = open()
    const other = '0a1b2c3d-4e5f-4061-8728-394a5b6c7d8e'
    repository.resolve({ documentKey: KEY })
    repository.resolve({ documentKey: other })

    repository.updateStyleProfile(KEY, '# Mine')

    expect(repository.resolve({ documentKey: other }).profileMarkdown).toBe(INITIAL_STYLE_PROFILE)
    db.close()
  })

  it('fails to update the profile of a document it never resolved', () => {
    const { db, repository } = open()

    expect(() => repository.updateStyleProfile(KEY, '# Profile')).toThrow(/not found/)
    db.close()
  })

  it('reads a known document with its profile and when the profile last changed', () => {
    const { db, repository } = open()
    repository.resolve({ documentKey: KEY, genre: 'narrativa-literaria' })
    expect(repository.get(KEY)).toEqual({
      documentKey: KEY,
      title: null,
      genre: 'narrativa-literaria',
      profileMarkdown: INITIAL_STYLE_PROFILE,
      profileUpdatedAt: null
    })

    repository.updateStyleProfile(KEY, '# Mine')

    expect(repository.get(KEY)?.profileMarkdown).toBe('# Mine')
    expect(repository.get(KEY)?.profileUpdatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    db.close()
  })

  it('has nothing for a document it never saw', () => {
    const { db, repository } = open()

    expect(repository.get(KEY)).toBeUndefined()
    db.close()
  })

  it('shows the title set in the hub over the Word name, and keeps it through later analyses', () => {
    const { db, repository } = open()
    repository.resolve({ documentKey: KEY, title: 'Documento1.docx' })
    expect(repository.get(KEY)?.title).toBe('Documento1.docx')

    expect(repository.setCustomTitle(KEY, 'Mi novela')).toBe(true)
    repository.resolve({ documentKey: KEY, title: 'Documento1 (copia).docx' })

    expect(repository.get(KEY)?.title).toBe('Mi novela')
    expect(repository.setCustomTitle(KEY, null)).toBe(true)
    expect(repository.get(KEY)?.title).toBe('Documento1 (copia).docx')
    db.close()
  })

  it('resolves the same title get shows once the hub has set one', () => {
    const { db, repository } = open()
    repository.resolve({ documentKey: KEY, title: 'Documento1.docx' })
    repository.setCustomTitle(KEY, 'Mi novela')

    expect(repository.resolve({ documentKey: KEY }).title).toBe('Mi novela')
    expect(repository.resolve({ documentKey: KEY, title: 'Otro.docx' }).title).toBe('Mi novela')
    expect(repository.resolve({ documentKey: KEY }).title).toBe(repository.get(KEY)?.title)
    db.close()
  })

  it('cannot title a document it never saw', () => {
    const { db, repository } = open()

    expect(repository.setCustomTitle(KEY, 'Mi novela')).toBe(false)
    db.close()
  })

  it('lists every document, the most recently changed profile first and unchanged ones last', () => {
    const { db, repository } = open()
    const keys = ['b-untouched', 'a-untouched', 'older', 'newer']
    for (const documentKey of keys) repository.resolve({ documentKey })
    db.prepare(
      "UPDATE document SET profile_updated_at = '2026-01-01T00:00:00.000Z' WHERE document_key = 'older'"
    ).run()
    db.prepare(
      "UPDATE document SET profile_updated_at = '2026-02-01T00:00:00.000Z' WHERE document_key = 'newer'"
    ).run()

    expect(repository.list().map((document) => document.documentKey)).toEqual([
      'newer',
      'older',
      'a-untouched',
      'b-untouched'
    ])
    db.close()
  })
})
