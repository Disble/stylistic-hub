import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NewCard, NewTest, TestResult } from '../../../ports/experiment-repository'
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

/** A card of the canvas, invented. */
const CARD: NewCard = {
  id: 'c1',
  experimentId: 'e1',
  kind: 'choose_one',
  x: 10,
  y: 20,
  w: 240,
  h: 180,
  data: { question: 'Which prompt?', options: ['Today', 'Yesterday'] }
}

describe('SqliteExperimentRepository', () => {
  it('stores an experiment that starts from a suggestion, open, and reads it back', () => {
    const repo = open()

    const created = repo.create({ id: 'e1', name: 'Voseo', problem: PROBLEM })

    expect(created).toEqual({
      id: 'e1',
      name: 'Voseo',
      state: 'open',
      problem: PROBLEM,
      question: null,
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
      expects: null,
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

  it('stores the question an experiment is opened with, and the expectation of a test, across a restart', () => {
    const first = openDatabase(file())
    const stored = new SqliteExperimentRepository(first)
    stored.create({ id: 'e1', name: 'Voseo', problem: null, question: 'Does it keep the voseo?' })
    stored.addTest({ ...TEST, expects: 'The voseo stays.' })
    first.close()

    const repo = open()

    expect(repo.get('e1')?.question).toBe('Does it keep the voseo?')
    expect(repo.test('t1')?.expects).toBe('The voseo stays.')
  })

  it('stores a test of one recorded model step with its span and no parts, across a restart, and keeps a span result', () => {
    const first = openDatabase(file())
    const stored = new SqliteExperimentRepository(first)
    stored.create({ id: 'e1', name: 'Perfil', problem: null })
    stored.addTest({
      ...TEST,
      parts: [],
      spanId: 'm-1',
      edits: [{ pass: 'profile-update', old: 'a', new: 'b' }],
      watchedSuggestionId: null
    })
    stored.start('t1')
    stored.finish('t1', {
      parts: [],
      cost: 0.5,
      tokens: 120,
      requests: 1,
      span: {
        spanId: 'm-1',
        step: 'profile-update',
        before: { profileMarkdown: '# Uno', changeSummary: 'Uno.' },
        after: { profileMarkdown: '# Otro', changeSummary: 'Cambiado.' },
        provenance: {
          recorded: { provider: 'anthropic', model: 'claude-x', fastTier: false, promptVersion: 'v1' },
          replay: { provider: 'opencode-go', model: 'm', fastTier: true, promptVersion: 'v2' }
        }
      }
    })
    first.close()

    const repo = open()
    const test = repo.test('t1')

    expect(test).toMatchObject({
      spanId: 'm-1',
      parts: [],
      edits: [{ pass: 'profile-update', old: 'a', new: 'b' }],
      state: 'done'
    })
    expect(test?.result?.span?.after).toEqual({ profileMarkdown: '# Otro', changeSummary: 'Cambiado.' })
  })

  it('keeps a test of parts without a span, exactly as before', () => {
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: null })

    const added = repo.addTest(TEST)

    expect('spanId' in added).toBe(false)
    expect(added.parts).toEqual(TEST.parts)
  })

  it('sets the question of an experiment, marking it changed, and says no, changing nothing, for one not there', () => {
    vi.useFakeTimers({ now: new Date('2026-12-19T10:00:00Z') })
    const repo = open()
    repo.create({ id: 'e1', name: 'Voseo', problem: PROBLEM })
    vi.setSystemTime(new Date('2026-12-19T11:00:00Z'))

    expect(repo.setQuestion('e1', 'Does it keep the voseo?')).toBe(true)
    expect(repo.setQuestion('nope', 'x')).toBe(false)

    expect(repo.get('e1')).toMatchObject({
      question: 'Does it keep the voseo?',
      problem: PROBLEM,
      state: 'open',
      updatedAt: '2026-12-19T11:00:00.000Z'
    })
    expect(repo.list().map(({ id }) => id)).toEqual(['e1'])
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

  it('closes an open experiment once, keeps it across a restart and says no for any other', () => {
    const repository = open()
    repository.create({ id: 'e1', name: 'x', problem: null })

    expect(repository.close('e1')).toBe(true)
    expect(repository.close('e1')).toBe(false)
    expect(repository.close('nope')).toBe(false)

    expect(repository.get('e1')?.state).toBe('closed')
    opened.forEach((db) => db.close())
    expect(open().get('e1')?.state).toBe('closed')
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

  describe('canvas cards', () => {
    it('stores a card with its place, size and data, and keeps it across a restart', () => {
      const first = openDatabase(file())
      const before = new SqliteExperimentRepository(first)
      before.create({ id: 'e1', name: 'Voseo', problem: null })
      before.addCard(CARD)
      first.close()

      const repo = open()

      expect(repo.cards('e1')).toEqual([expect.objectContaining({ ...CARD, choice: null })])
      expect(repo.card('c1')?.data).toEqual(CARD.data)
    })

    it('refuses a card of an experiment that does not exist, and keeps the cards apart by experiment', () => {
      const repo = open()
      repo.create({ id: 'e1', name: 'Voseo', problem: null })
      repo.create({ id: 'e2', name: 'Other', problem: null })
      repo.addCard(CARD)

      expect(() => repo.addCard({ ...CARD, id: 'c2', experimentId: 'nope' })).toThrow()
      expect(repo.cards('e2')).toEqual([])
    })

    it('changes the place and the data, leaving what was not given, and marks the experiment changed', () => {
      vi.useFakeTimers({ now: new Date('2026-12-19T10:00:00Z') })
      const repo = open()
      repo.create({ id: 'e1', name: 'Voseo', problem: null })
      repo.addCard(CARD)
      vi.setSystemTime(new Date('2026-12-19T11:00:00Z'))

      const moved = repo.changeCard('c1', { x: 300, y: 40 })

      expect(moved).toMatchObject({ x: 300, y: 40, w: 240, h: 180, data: CARD.data })
      expect(repo.get('e1')?.updatedAt).toBe('2026-12-19T11:00:00.000Z')
      expect(repo.changeCard('nope', { x: 1 })).toBeUndefined()
    })

    it('stores the user’s choice, and clears it when the agent changes the data', () => {
      const repo = open()
      repo.create({ id: 'e1', name: 'Voseo', problem: null })
      repo.addCard(CARD)

      repo.choose('c1', 'Today')
      const kept = repo.changeCard('c1', { x: 5 })
      const cleared = repo.changeCard('c1', { data: { question: 'Again?', options: ['A', 'B'] } })

      expect(kept?.choice).toBe('Today')
      expect(cleared?.choice).toBeNull()
    })

    it('stores one comment per card, the last write replacing it, and keeps it when the data changes', () => {
      const repo = open()
      repo.create({ id: 'e1', name: 'Voseo', problem: null })
      repo.addCard(CARD)

      repo.comment('c1', 'Why these options?')
      repo.comment('c1', 'Add a third option')
      repo.comment('nope', 'ignored')
      const changed = repo.changeCard('c1', { data: { question: 'Again?', options: ['A', 'B'] } })

      expect(repo.card('c1')?.comment).toBe('Add a third option')
      expect(changed?.comment).toBe('Add a third option')
    })

    it('removes a card and says whether there was one', () => {
      const repo = open()
      repo.create({ id: 'e1', name: 'Voseo', problem: null })
      repo.addCard(CARD)

      expect([repo.removeCard('c1'), repo.removeCard('c1')]).toEqual([true, false])
      expect(repo.cards('e1')).toEqual([])
    })
  })
})
