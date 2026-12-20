import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewTest, TestResult } from '../../../ports/experiment-repository'
import { openDatabase } from '../database'
import { SqliteExperimentRepository } from './experiment-repository'

/** Fresh folder for each test's database file. */
let dir: string
/** The databases this test opened, closed before the folder goes. */
let opened: DatabaseSync[]

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-experiments-'))
  opened = []
})

afterEach(() => {
  vi.useRealTimers()
  for (const db of opened) if (db.isOpen) db.close()
  rmSync(dir, { recursive: true, force: true })
})

/** The database file of this test's hub. */
const file = () => join(dir, 'stylistic.db')

/** The repository over this test's database file, opened now. */
function open(): SqliteExperimentRepository {
  const db = openDatabase(file())
  opened.push(db)
  return new SqliteExperimentRepository(db)
}

/** The problem an experiment starts from. */
const PROBLEM = { suggestionId: 's1', analysisId: 'a1', chunkId: 'c1', part: 2 }

/** A test definition with every field set. */
const TEST: NewTest = {
  id: 't1',
  experimentId: 'e1',
  analysisId: 'a1',
  parts: [{ chunkId: 'c1', part: 2 }],
  edits: [{ pass: 'correction', old: 'a', new: 'b' }],
  watchedSuggestionId: 's1',
  estimate: { cost: 0.5, tokens: 1200, requests: 3 }
}

/** What a finished test stores. */
const RESULT = {
  parts: [{ chunkId: 'c1', part: 2, comparison: { accepted: 1 }, fromCurrent: ['genre'] }],
  cost: 0.4,
  tokens: 900,
  requests: 2
} as unknown as TestResult

describe('SqliteExperimentRepository', () => {
  it('stores an experiment that starts from a suggestion, open, and reads it back', () => {
    const repo = open()

    const created = repo.create({ id: 'e1', name: 'Voseo', problem: PROBLEM })

    expect(created).toEqual({
      id: 'e1',
      name: 'Voseo',
      state: 'open',
      problem: PROBLEM,
      createdAt: expect.any(String),
      updatedAt: created.createdAt
    })
    expect(repo.get('e1')).toEqual(created)
    expect(repo.get('nope')).toBeUndefined()
  })

  it('stores an experiment that starts from no suggestion, with no problem', () => {
    const repo = open()

    expect(repo.create({ id: 'e1', name: 'Libre', problem: null }).problem).toBeNull()
    expect(repo.get('e1')?.problem).toBeNull()
  })

  it('keeps what it stored across a restart of the database', () => {
    const first = openDatabase(file())
    new SqliteExperimentRepository(first).create({ id: 'e1', name: 'Voseo', problem: PROBLEM })
    new SqliteExperimentRepository(first).addTest(TEST)
    first.close()

    const repo = open()

    expect(repo.get('e1')?.name).toBe('Voseo')
    expect(repo.test('t1')?.parts).toEqual(TEST.parts)
  })

  it('stores a test as planned, with its definition and estimate, and no result', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })

    const added = repo.addTest(TEST)

    expect(added).toEqual({
      ...TEST,
      state: 'planned',
      result: null,
      error: null,
      createdAt: expect.any(String),
      finishedAt: null
    })
    expect(repo.test('t1')).toEqual(added)
    expect(repo.test('nope')).toBeUndefined()
  })

  it('stores a test with no watched suggestion and no edits', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })

    const added = repo.addTest({ ...TEST, edits: [], watchedSuggestionId: null })

    expect(added.edits).toEqual([])
    expect(added.watchedSuggestionId).toBeNull()
  })

  it('refuses a test of an experiment that does not exist', () => {
    const repo = open()

    expect(() => repo.addTest(TEST)).toThrow()
  })

  it('lists the experiments with the one changed last first, and an experiment’s tests oldest first', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const repo = open()
    /** Stores something one second after the last thing, so each change has its own instant. */
    const later = <T>(store: () => T): T => {
      vi.setSystemTime(Date.now() + 1000)
      return store()
    }
    later(() => repo.create({ id: 'e1', name: 'Uno', problem: null }))
    later(() => repo.create({ id: 'e2', name: 'Dos', problem: null }))
    later(() => repo.addTest({ ...TEST, id: 't1' }))
    later(() => repo.addTest({ ...TEST, id: 't2' }))
    later(() => repo.addTest({ ...TEST, id: 't3', experimentId: 'e2' }))
    later(() => repo.addTest({ ...TEST, id: 't4' }))

    expect(repo.list().map((e) => e.id)).toEqual(['e1', 'e2'])
    expect(repo.tests('e1').map((t) => t.id)).toEqual(['t1', 't2', 't4'])
    expect(repo.tests('e2').map((t) => t.id)).toEqual(['t3'])
    expect(repo.tests('nope')).toEqual([])
  })

  it('starts a planned test once, and no other', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })
    repo.addTest(TEST)

    expect(repo.start('t1')).toBe(true)
    expect(repo.test('t1')?.state).toBe('running')
    expect(repo.start('t1')).toBe(false)
    expect(repo.start('nope')).toBe(false)
  })

  it('stores the result of a running test and marks it done', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })
    repo.addTest(TEST)
    repo.start('t1')

    repo.finish('t1', RESULT)

    expect(repo.test('t1')).toMatchObject({
      state: 'done',
      result: RESULT,
      error: null,
      finishedAt: expect.any(String)
    })
    expect(repo.start('t1')).toBe(false)
  })

  it('marks a running test failed with the reason', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })
    repo.addTest(TEST)
    repo.start('t1')

    repo.fail('t1', 'The model request failed: 529')

    expect(repo.test('t1')).toMatchObject({
      state: 'failed',
      result: null,
      error: 'The model request failed: 529',
      finishedAt: expect.any(String)
    })
  })

  it('leaves a planned test alone when a result or a failure arrives for it', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })
    repo.addTest(TEST)

    repo.finish('t1', RESULT)
    repo.fail('t1', 'late')

    expect(repo.test('t1')).toMatchObject({ state: 'planned', result: null, error: null, finishedAt: null })
  })
})
