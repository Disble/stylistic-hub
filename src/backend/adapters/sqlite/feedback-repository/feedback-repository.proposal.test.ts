import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS } from '../database/database.constants'
import { openDatabase } from '../database'
import { SqliteFeedbackRepository } from './feedback-repository'

/** Fresh folder for each test's database file. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-feedback-proposal-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('SqliteFeedbackRepository, proposal storage on an old database', () => {
  it('adds nullable proposal columns to a schema-14 database, keeps its rows and stores new proposals', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 14)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO document (document_key, title, genre, processing_config, profile_markdown, profile_updated_at, custom_title)
      VALUES ('doc', NULL, 'general', '{}', '# Perfil', NULL, NULL);
    INSERT INTO analysis (id, document_key, status, profile_status, created_at)
      VALUES ('a1', 'doc', 'completed', 'updated', '2026-12-01T00:00:00.000Z');
    INSERT INTO analysis_chunk (analysis_id, chunk_id, position, status, parts_total, parts_done)
      VALUES ('a1', 'c1', 0, 'completed', 1, 1);
    INSERT INTO suggestion (id, analysis_id, chunk_id, part, position, body)
      VALUES ('0123456789abcdef', 'a1', 'c1', 0, 0, '{"type":"track-change","suggestedText":"celeste"}');
    INSERT INTO feedback (id, suggestion_id, action, comment, status, outcome, created_at)
      VALUES ('f-old', '0123456789abcdef', 'accept', 'Está bien.', 'completed', 'updated', '2026-12-01T00:00:00.000Z');
    PRAGMA user_version = 14;`)
    raw.close()

    const db = openDatabase(file)
    const feedback = new SqliteFeedbackRepository(db)
    const created = feedback.create({
      id: 'f-new',
      suggestionId: '0123456789abcdef',
      action: 'reject',
      proposal: { text: 'turquesa', origin: 'alternative' },
      consulted: true
    })

    expect(feedback.get('f-old')).toEqual({
      id: 'f-old',
      suggestionId: '0123456789abcdef',
      action: 'accept',
      comment: 'Está bien.',
      status: 'completed',
      outcome: 'updated',
      createdAt: '2026-12-01T00:00:00.000Z'
    })
    expect(created.proposal).toEqual({ text: 'turquesa', origin: 'alternative' })
    expect(created.consulted).toBe(true)
    expect(feedback.get('f-new')?.proposal).toEqual({ text: 'turquesa', origin: 'alternative' })
    expect(feedback.get('f-new')?.consulted).toBe(true)
    expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: 16 })
    expect(db.prepare('SELECT min_reader_schema FROM schema_meta').get()).toEqual({
      min_reader_schema: 3
    })
    db.close()
  })
})
