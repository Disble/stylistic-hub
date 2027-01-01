import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase } from './database'
import { MIGRATIONS, SCHEMA_VERSION } from './database.constants'

/** Fresh folder for each test's database file. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-db-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** Reads SQLite's schema version from a file without migrating it. */
function userVersion(file: string): number {
  const raw = new DatabaseSync(file)
  const { user_version } = raw.prepare('PRAGMA user_version').get() as { user_version: number }
  raw.close()
  return user_version
}

/** The schema version and recorded minReaderSchema of a migrated database (src/shared/schema-state.ts reads them for the hub). */
function readSchemaState(file: string): { userVersion: number; minReaderSchema: number } {
  const raw = new DatabaseSync(file, { readOnly: true })
  const { value } = raw.prepare('SELECT min_reader_schema AS value FROM schema_meta').get() as {
    value: number
  }
  raw.close()
  return { userVersion: userVersion(file), minReaderSchema: value }
}

/** Writes a database as a newer hub would: a higher user_version and its own minReaderSchema. */
function writeNewerDatabase(file: string, version: number, minReaderSchema: number): void {
  openDatabase(file).close()
  const raw = new DatabaseSync(file)
  raw.exec(`UPDATE schema_meta SET min_reader_schema = ${minReaderSchema}; PRAGMA user_version = ${version};`)
  raw.close()
}

describe('openDatabase', () => {
  it('creates the file and applies every migration, recording the version', () => {
    const file = join(dir, 'stylistic.db')

    openDatabase(file).close()

    expect(userVersion(file)).toBeGreaterThanOrEqual(1)
  })

  it('opens an up-to-date database without migrating it again', () => {
    const file = join(dir, 'stylistic.db')
    openDatabase(file).close()
    const version = userVersion(file)

    const db = openDatabase(file)
    db.close()

    expect(userVersion(file)).toBe(version)
  })

  it('upgrades a database from before API v1 and keeps its documents and preferences', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    // The schema the hub shipped before API v1 (user_version 2).
    raw.exec(`CREATE TABLE document (
      document_key TEXT PRIMARY KEY, title TEXT,
      genre TEXT NOT NULL CHECK (genre IN ('narrativa-literaria', 'ensayo-academico', 'periodismo-cultural', 'general')),
      processing_config TEXT NOT NULL CHECK (json_valid(processing_config) AND json_type(processing_config) = 'object'),
      profile_markdown TEXT NOT NULL) STRICT;
    CREATE TABLE preferences (id INTEGER PRIMARY KEY CHECK (id = 1),
      correction_instructions TEXT CHECK (length(correction_instructions) <= 4000)) STRICT;
    INSERT INTO document VALUES ('doc', 'Sofía', 'narrativa-literaria', '{}', '# Perfil');
    INSERT INTO preferences VALUES (1, 'Respeta el voseo');
    PRAGMA user_version = 2;`)
    raw.close()

    const db = openDatabase(file)

    expect(
      db.prepare('SELECT document_key, genre, profile_markdown, profile_updated_at FROM document').all()
    ).toEqual([
      {
        document_key: 'doc',
        genre: 'narrativa-literaria',
        profile_markdown: '# Perfil',
        profile_updated_at: null
      }
    ])
    expect(db.prepare('SELECT correction_instructions FROM preferences').get()).toEqual({
      correction_instructions: 'Respeta el voseo'
    })
    expect(db.prepare('SELECT count(*) AS n FROM analysis').get()).toEqual({ n: 0 })
    db.close()
    expect(userVersion(file)).toBe(16)
  })

  it('refuses a database written by a newer hub', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    raw.exec('PRAGMA user_version = 999')
    raw.close()

    expect(() => openDatabase(file)).toThrow(/newer/)
  })

  it('opens a newer database whose minReaderSchema this hub meets, leaving it as it was', () => {
    const file = join(dir, 'stylistic.db')
    writeNewerDatabase(file, SCHEMA_VERSION + 2, SCHEMA_VERSION)

    const db = openDatabase(file)
    db.close()

    expect(readSchemaState(file)).toEqual({
      userVersion: SCHEMA_VERSION + 2,
      minReaderSchema: SCHEMA_VERSION
    })
    expect(existsSync(join(dir, 'backups'))).toBe(false)
  })

  it('refuses a newer database whose minReaderSchema is above this hub, naming both numbers', () => {
    const file = join(dir, 'stylistic.db')
    writeNewerDatabase(file, SCHEMA_VERSION + 2, SCHEMA_VERSION + 1)

    expect(() => openDatabase(file)).toThrow(/newer/)
    expect(() => openDatabase(file)).toThrow(`readable from schema ${SCHEMA_VERSION + 1}`)
    expect(() => openDatabase(file)).toThrow(`this hub reads schema ${SCHEMA_VERSION}`)
  })

  it('records minReaderSchema in a new database: the 0.0.1 schemas are contracts, analysis_part, custom_title, fast_mode, step_settings, experiments, developer switches, canvas cards, card comments, the question and expectation, the span, inquiries, feedback proposal and consulted expands', () => {
    const file = join(dir, 'stylistic.db')

    openDatabase(file).close()

    expect(SCHEMA_VERSION).toBe(16)
    expect(MIGRATIONS.map((m) => m.kind)).toEqual([
      'contract',
      'contract',
      'contract',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand',
      'expand'
    ])
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
  })

  it('adds inquiries to a schema-13 database as an expand: data kept, minReaderSchema 3, one schema-13 backup', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 13)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO preferences (id, correction_instructions) VALUES (1, 'Respeta el voseo');
    PRAGMA user_version = 13;`)
    raw.close()

    const db = openDatabase(file)
    const preferences = db.prepare('SELECT correction_instructions FROM preferences').get()
    const inquiries = db.prepare('SELECT * FROM inquiry').all()
    db.close()

    expect(preferences).toEqual({ correction_instructions: 'Respeta el voseo' })
    expect(inquiries).toEqual([])
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema13-\d{14}\.db$/)
  })

  it('adds the span of a test to a schema-12 database as an expand: rows kept with none, minReaderSchema 3, one schema-12 backup', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 12)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO experiment VALUES ('e1', 'Voseo', 'open', NULL, NULL, NULL, NULL, 't', 't', NULL);
    INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, edits, state, estimate, created_at)
      VALUES ('t1', 'e1', 'a1', '[]', '[]', 'planned', '{}', 't');
    PRAGMA user_version = 12;`)
    raw.close()

    const db = openDatabase(file)
    const test = db.prepare('SELECT id, span_id, expects FROM experiment_test').get()
    db.close()

    expect(test).toEqual({ id: 't1', span_id: null, expects: null })
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema12-\d{14}\.db$/)
  })

  it('adds the question and the expectation to a schema-11 database as an expand: rows kept with neither, minReaderSchema 3, one schema-11 backup', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 11)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO experiment VALUES ('e1', 'Voseo', 'open', NULL, NULL, NULL, NULL, 't', 't');
    INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, edits, state, estimate, created_at)
      VALUES ('t1', 'e1', 'a1', '[]', '[]', 'planned', '{}', 't');
    PRAGMA user_version = 11;`)
    raw.close()

    const db = openDatabase(file)
    const experiment = db.prepare('SELECT id, name, question FROM experiment').get()
    const test = db.prepare('SELECT id, state, expects FROM experiment_test').get()
    db.close()

    expect(experiment).toEqual({ id: 'e1', name: 'Voseo', question: null })
    expect(test).toEqual({ id: 't1', state: 'planned', expects: null })
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema11-\d{14}\.db$/)
  })

  it('keeps a schema-12 server able to write experiments and tests in a database with the span column', () => {
    const file = join(dir, 'stylistic.db')
    openDatabase(file).close()
    const older = new DatabaseSync(file)
    older.exec('PRAGMA user_version = 12')
    older.exec(`INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, created_at, updated_at)
      VALUES ('e1', 'n', 'open', NULL, NULL, NULL, NULL, 't', 't');
    INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, edits, watched_suggestion_id, state, estimate, created_at)
      VALUES ('t1', 'e1', 'a1', '[]', '[]', NULL, 'planned', '{}', 't')`)
    const rows = [
      older.prepare('SELECT question FROM experiment').get(),
      older.prepare('SELECT expects, span_id FROM experiment_test').get()
    ]
    older.close()

    expect(rows).toEqual([{ question: null }, { expects: null, span_id: null }])
    expect(readSchemaState(file).minReaderSchema).toBe(3)
  })

  it('keeps a schema-11 server able to write experiments and tests in a database with the question and the expectation', () => {
    const file = join(dir, 'stylistic.db')
    openDatabase(file).close()
    const older = new DatabaseSync(file)
    older.exec('PRAGMA user_version = 11')
    older.exec(`INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, created_at, updated_at)
      VALUES ('e1', 'n', 'open', NULL, NULL, NULL, NULL, 't', 't');
    INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, edits, watched_suggestion_id, state, estimate, created_at)
      VALUES ('t1', 'e1', 'a1', '[]', '[]', NULL, 'planned', '{}', 't')`)
    const rows = [
      older.prepare('SELECT question FROM experiment').get(),
      older.prepare('SELECT expects FROM experiment_test').get()
    ]
    older.close()

    expect(rows).toEqual([{ question: null }, { expects: null }])
    expect(readSchemaState(file).minReaderSchema).toBe(3)
  })

  it('takes no backup of a brand-new database or of one with no migration pending', () => {
    const file = join(dir, 'stylistic.db')

    openDatabase(file).close()
    openDatabase(file).close()

    expect(existsSync(join(dir, 'backups'))).toBe(false)
  })

  it('backs up the database with VACUUM INTO before migrating it', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    raw.exec(MIGRATIONS[0]!.sql)
    raw.exec(MIGRATIONS[1]!.sql)
    raw.exec(
      `INSERT INTO document VALUES ('doc', 'Sofía', 'general', '{}', '# Perfil'); PRAGMA user_version = 2;`
    )
    raw.close()

    openDatabase(file).close()

    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema2-\d{14}\.db$/)
    const backup = new DatabaseSync(join(dir, 'backups', backups[0]!), { readOnly: true })
    expect(backup.prepare('SELECT document_key, title FROM document').all()).toEqual([
      { document_key: 'doc', title: 'Sofía' }
    ])
    expect(backup.prepare('PRAGMA user_version').get()).toEqual({ user_version: 2 })
    backup.close()
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
  })

  it('opens a 0.0.1 database, backs it up, keeps every row and reports minReaderSchema 3', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 3)) raw.exec(migration.sql)
    raw.exec(`INSERT INTO document VALUES ('doc', 'Sofía', 'general', '{}', '# Perfil', '2026-01-01');
    INSERT INTO preferences VALUES (1, 'Respeta el voseo');
    INSERT INTO analysis VALUES ('a1', 'doc', 'completed', 'updated', 'run', '2026-01-01', '2026-01-02');
    INSERT INTO analysis_chunk VALUES ('a1', 'c1', 0, 'completed', 1, 1, 0, NULL);
    INSERT INTO suggestion VALUES ('s1', 'a1', 'c1', 0, 0, '{}');
    INSERT INTO feedback VALUES ('f1', 's1', 'accept', NULL, 'completed', 'updated', NULL, NULL, '2026-01-02');
    PRAGMA user_version = 3;`)
    raw.close()

    const db = openDatabase(file)
    const counts = ['document', 'preferences', 'analysis', 'analysis_chunk', 'suggestion', 'feedback'].map(
      (table) => (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n
    )
    db.close()

    expect(counts).toEqual([1, 1, 1, 1, 1, 1])
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    expect(existsSync(join(dir, 'backups'))).toBe(true)
  })

  it('adds custom_title to a schema-4 database as an expand: data kept, minReaderSchema 3, one schema-4 backup', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 4)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO document (document_key, title, genre, processing_config, profile_markdown, profile_updated_at)
      VALUES ('k1', 'Word name', 'general', '{}', '# P', '2026-01-01T00:00:00.000Z');
    PRAGMA user_version = 4;`)
    raw.close()

    const db = openDatabase(file)
    const row = db.prepare('SELECT * FROM document').get()
    db.close()

    expect(row).toEqual({
      document_key: 'k1',
      title: 'Word name',
      genre: 'general',
      processing_config: '{}',
      profile_markdown: '# P',
      profile_updated_at: '2026-01-01T00:00:00.000Z',
      custom_title: null
    })
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema4-\d{14}\.db$/)
    expect(userVersion(join(dir, 'backups', backups[0]!))).toBe(4)
  })

  it('adds fast_mode to a schema-5 database as an expand: instructions kept, fast off, minReaderSchema 3, one schema-5 backup', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 5)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO preferences VALUES (1, 'Respeta el voseo');
    PRAGMA user_version = 5;`)
    raw.close()

    const db = openDatabase(file)
    const row = db.prepare('SELECT * FROM preferences').get()
    db.close()

    expect(row).toEqual({
      id: 1,
      correction_instructions: 'Respeta el voseo',
      fast_mode: 0,
      developer_metrics: 0,
      developer_experiments: 0
    })
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema5-\d{14}\.db$/)
  })

  it('keeps a schema-5 server able to read and write preferences in a database with fast_mode', () => {
    const file = join(dir, 'stylistic.db')
    openDatabase(file).close()
    const raw = new DatabaseSync(file)

    raw.exec("INSERT INTO preferences (id, correction_instructions) VALUES (1, 'x')")

    expect(raw.prepare('SELECT fast_mode FROM preferences').get()).toEqual({ fast_mode: 0 })
    raw.close()
  })

  it('adds step_settings to a schema-6 database as an expand: data kept, minReaderSchema 3, one schema-6 backup', () => {
    const file = join(dir, 'stylistic.db')
    const raw = new DatabaseSync(file)
    for (const migration of MIGRATIONS.slice(0, 6)) raw.exec(migration.sql)
    raw.exec(`CREATE TABLE schema_meta (id INTEGER PRIMARY KEY CHECK (id = 1), min_reader_schema INTEGER NOT NULL) STRICT;
    INSERT INTO schema_meta VALUES (1, 3);
    INSERT INTO preferences VALUES (1, 'Respeta el voseo', 1);
    PRAGMA user_version = 6;`)
    raw.close()

    const db = openDatabase(file)
    const prefs = db.prepare('SELECT * FROM preferences').get()
    const settings = db.prepare('SELECT * FROM step_settings').all()
    db.close()

    expect(prefs).toEqual({
      id: 1,
      correction_instructions: 'Respeta el voseo',
      fast_mode: 1,
      developer_metrics: 0,
      developer_experiments: 0
    })
    expect(settings).toEqual([])
    expect(readSchemaState(file)).toEqual({ userVersion: 16, minReaderSchema: 3 })
    const backups = readdirSync(join(dir, 'backups'))
    expect(backups).toHaveLength(1)
    expect(backups[0]).toMatch(/^stylistic-schema6-\d{14}\.db$/)
  })

  it('keeps a schema-6 server able to open and use a database with step_settings', () => {
    const file = join(dir, 'stylistic.db')
    openDatabase(file).close()
    const raw = new DatabaseSync(file)
    raw.exec("INSERT INTO step_settings VALUES ('correction', 'model', '\"openai/gpt-5\"')")
    raw.exec('PRAGMA user_version = 6')
    raw.close()

    const older = new DatabaseSync(file)
    older.exec("INSERT INTO preferences (id, correction_instructions) VALUES (1, 'x')")
    expect(older.prepare('SELECT fast_mode FROM preferences').get()).toEqual({ fast_mode: 0 })
    older.close()
    expect(readSchemaState(file).minReaderSchema).toBe(3)
  })

  it('stores a step setting once per step and option, strictly typed, with no list of step names', () => {
    const db = openDatabase(join(dir, 'stylistic.db'))
    db.exec("INSERT INTO step_settings VALUES ('any-future-step', 'model', '\"a/b\"')")

    expect(() =>
      db.exec("INSERT INTO step_settings VALUES ('any-future-step', 'model', '\"c/d\"')")
    ).toThrow()
    expect(() => db.exec("INSERT INTO step_settings VALUES ('s', 'o', X'00')")).toThrow()
    db.close()
  })

  it('keeps a schema-7 server able to open a database with the experiment tables, which it never reads', () => {
    const file = join(dir, 'stylistic.db')
    openDatabase(file).close()
    const raw = new DatabaseSync(file)
    raw.exec(
      "INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, created_at, updated_at) VALUES ('e1', 'n', 'open', NULL, NULL, NULL, NULL, 't', 't')"
    )
    raw.exec('PRAGMA user_version = 7')
    raw.close()

    const older = new DatabaseSync(file)
    older.exec("INSERT INTO preferences (id, correction_instructions) VALUES (1, 'x')")
    older.close()
    expect(readSchemaState(file).minReaderSchema).toBe(3)
  })

  it('stores an experiment test only for an experiment, in a known state', () => {
    const db = openDatabase(join(dir, 'stylistic.db'))
    const test = (id: string, experiment: string, state: string) =>
      `INSERT INTO experiment_test (id, experiment_id, analysis_id, parts, edits, state, estimate, created_at)
       VALUES ('${id}', '${experiment}', 'a', '[]', '[]', '${state}', '{}', 't')`
    db.exec(
      "INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, created_at, updated_at) VALUES ('e1', 'n', 'open', NULL, NULL, NULL, NULL, 't', 't')"
    )

    db.exec(test('t1', 'e1', 'planned'))

    expect(() => db.exec(test('t2', 'nope', 'planned'))).toThrow()
    expect(() => db.exec(test('t3', 'e1', 'paused'))).toThrow()
    db.close()
  })

  it('keeps a schema-9 server able to open a database with the canvas table, and stores a card only for an experiment', () => {
    const file = join(dir, 'stylistic.db')
    const db = openDatabase(file)
    const card = (id: string, experiment: string) =>
      `INSERT INTO canvas_card (id, experiment_id, kind, x, y, w, h, data, created_at, updated_at)
       VALUES ('${id}', '${experiment}', 'requirements', 0, 0, 200, 100, '{}', 't', 't')`
    db.exec(
      "INSERT INTO experiment (id, name, state, suggestion_id, analysis_id, chunk_id, part, created_at, updated_at) VALUES ('e1', 'n', 'open', NULL, NULL, NULL, NULL, 't', 't')"
    )

    db.exec(card('c1', 'e1'))

    expect(() => db.exec(card('c2', 'nope'))).toThrow()
    db.exec('PRAGMA user_version = 9')
    db.close()
    const older = new DatabaseSync(file)
    older.exec("INSERT INTO preferences (id, correction_instructions) VALUES (1, 'x')")
    older.close()
    expect(readSchemaState(file).minReaderSchema).toBe(3)
  })

  it('uses WAL', () => {
    const db = openDatabase(join(dir, 'stylistic.db'))

    expect(db.prepare('PRAGMA journal_mode').get()).toEqual({ journal_mode: 'wal' })
    db.close()
  })
})

/**
 * Statements an expand migration must not contain: they break what the previous release reads. Any DROP counts,
 * since SQLite accepts `ALTER TABLE t DROP b` without the COLUMN keyword.
 */
const CONTRACT_ONLY = /\bDROP\b|\bRENAME\b|\bALTER\s+COLUMN\b/i

describe('expand/contract rule', () => {
  it('flags the statements that break the previous release, case-insensitively', () => {
    expect(CONTRACT_ONLY.test('ALTER TABLE document drop column title')).toBe(true)
    expect(CONTRACT_ONLY.test('drop table preferences')).toBe(true)
    expect(CONTRACT_ONLY.test('ALTER TABLE document Rename TO doc')).toBe(true)
    expect(CONTRACT_ONLY.test('ALTER TABLE document alter column title')).toBe(true)
    expect(CONTRACT_ONLY.test('ALTER TABLE t DROP b')).toBe(true)
    expect(CONTRACT_ONLY.test('ALTER TABLE document ADD COLUMN x TEXT; CREATE TABLE y (id TEXT)')).toBe(false)
  })

  it('no migration marked expand drops, renames or alters what the previous release reads', () => {
    const offending = MIGRATIONS.filter((m) => m.kind === 'expand' && CONTRACT_ONLY.test(m.sql))

    expect(offending).toEqual([])
  })
})
