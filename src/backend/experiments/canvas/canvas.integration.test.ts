import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase } from '../../adapters/sqlite/database'
import { SqliteExperimentRepository } from '../../adapters/sqlite/experiment-repository'
import { createCanvas } from './canvas'
import type { CanvasService } from './canvas.types'

/** Fresh folder for each test's database. */
let dir: string
/** This test's hub database. */
let db: DatabaseSync
/** The store the canvas keeps its cards in. */
let repository: SqliteExperimentRepository
/** The canvas under test. */
let canvas: CanvasService

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-canvas-'))
  db = openDatabase(join(dir, 'stylistic.db'))
  repository = new SqliteExperimentRepository(db)
  canvas = createCanvas({ repository })
  repository.create({ id: 'e1', name: 'Voseo', problem: null })
  repository.create({ id: 'e2', name: 'Other', problem: null })
})

afterEach(() => {
  db.close()
  rmSync(dir, { recursive: true, force: true })
})

/** A planned test of `experimentId` over part 0 of chunk c1. */
function planned(id: string, experimentId = 'e1') {
  return repository.addTest({
    id,
    experimentId,
    analysisId: 'a1',
    parts: [{ chunkId: 'c1', part: 0 }],
    edits: [],
    watchedSuggestionId: null,
    estimate: { cost: 0.1, tokens: 10, requests: 1 }
  })
}

/** The content of a "Choose one" card. */
const CHOOSE = {
  kind: 'choose_one',
  data: { question: 'Which prompt?', options: ['Today', 'Yesterday'] }
} as const

describe('createCanvas', () => {
  it('places a card of a kind with its data, giving it the default size and a free place', async () => {
    const first = await canvas.place({ experimentId: 'e1', content: CHOOSE })
    const second = await canvas.place({ experimentId: 'e1', content: CHOOSE })

    expect(first).toMatchObject({ experimentId: 'e1', kind: 'choose_one', data: CHOOSE.data, choice: null })
    expect(first.w).toBeGreaterThan(0)
    expect(first.h).toBeGreaterThan(0)
    expect([second.x, second.y]).not.toEqual([first.x, first.y])
    expect((await canvas.cards('e1')).map(({ id }) => id)).toEqual([first.id, second.id])
  })

  it('places a card where and as big as the agent says', async () => {
    const card = await canvas.place({ experimentId: 'e1', x: 500, y: 40, w: 300, h: 200, content: CHOOSE })

    expect(card).toMatchObject({ x: 500, y: 40, w: 300, h: 200 })
  })

  it('refuses a card for an experiment that is not there', async () => {
    await expect(canvas.place({ experimentId: 'nope', content: CHOOSE })).rejects.toMatchObject({
      code: 'not_found'
    })
    await expect(canvas.cards('nope')).rejects.toMatchObject({ code: 'not_found' })
  })

  it('draws a test card only from a test of the same experiment', async () => {
    planned('t1')
    planned('t2', 'e2')

    const card = await canvas.place({
      experimentId: 'e1',
      content: { kind: 'replay_plan', data: { testId: 't1' } }
    })

    expect(card.data).toEqual({ testId: 't1' })
    for (const testId of ['t2', 'nope'])
      await expect(
        canvas.place({ experimentId: 'e1', content: { kind: 'progress', data: { testId } } })
      ).rejects.toMatchObject({ code: 'not_found' })
  })

  it('takes the part a "Text before and now" card shows only from the parts of its test', async () => {
    planned('t1')
    const content = (part: number) => ({
      kind: 'text_before_now' as const,
      data: { testId: 't1', chunkId: 'c1', part }
    })

    await expect(canvas.place({ experimentId: 'e1', content: content(0) })).resolves.toBeDefined()
    await expect(canvas.place({ experimentId: 'e1', content: content(3) })).rejects.toMatchObject({
      code: 'not_found'
    })
  })

  it('checks every test a conclusion rests on', async () => {
    planned('t1')

    const place = (testIds: string[]) =>
      canvas.place({
        experimentId: 'e1',
        content: { kind: 'conclusion', data: { headline: 'Kept', text: 'Fewer lost.', testIds } }
      })

    await expect(place(['t1'])).resolves.toBeDefined()
    await expect(place(['t1', 'nope'])).rejects.toMatchObject({ code: 'not_found' })
  })

  it('changes a card’s place, size or data and keeps its kind', async () => {
    const card = await canvas.place({ experimentId: 'e1', content: CHOOSE })

    const moved = await canvas.change({ cardId: card.id, x: 900 })
    const reworded = await canvas.change({
      cardId: card.id,
      content: { kind: 'choose_one', data: { question: 'Again?', options: ['A', 'B'] } }
    })

    expect(moved).toMatchObject({ x: 900, data: CHOOSE.data })
    expect(reworded.data).toEqual({ question: 'Again?', options: ['A', 'B'] })
    await expect(
      canvas.change({
        cardId: card.id,
        content: { kind: 'conclusion', data: { headline: 'x', text: 'y', testIds: [] } }
      })
    ).rejects.toMatchObject({ code: 'conflict' })
    await expect(canvas.change({ cardId: 'nope', x: 1 })).rejects.toMatchObject({ code: 'not_found' })
  })

  it('checks the tests of changed data against the card’s own experiment', async () => {
    planned('t2', 'e2')
    const card = await canvas.place({
      experimentId: 'e1',
      content: { kind: 'progress', data: { testId: planned('t1').id } }
    })

    await expect(
      canvas.change({ cardId: card.id, content: { kind: 'progress', data: { testId: 't2' } } })
    ).rejects.toMatchObject({ code: 'not_found' })
  })

  it('removes a card', async () => {
    const card = await canvas.place({ experimentId: 'e1', content: CHOOSE })

    await canvas.remove(card.id)

    expect(await canvas.cards('e1')).toEqual([])
    await expect(canvas.remove(card.id)).rejects.toMatchObject({ code: 'not_found' })
  })

  it('stores the user’s choice among the options of a "Choose one" card', async () => {
    const card = await canvas.place({ experimentId: 'e1', content: CHOOSE })

    const chosen = await canvas.choose(card.id, 'Yesterday')

    expect(chosen.choice).toBe('Yesterday')
    expect((await canvas.cards('e1'))[0]?.choice).toBe('Yesterday')
  })

  it('refuses a choice that is not an option, on a card that is not a choice, or on no card', async () => {
    const card = await canvas.place({ experimentId: 'e1', content: CHOOSE })
    const other = await canvas.place({
      experimentId: 'e1',
      content: { kind: 'requirements', data: { items: [{ text: 'No lowercase', met: false }] } }
    })

    await expect(canvas.choose(card.id, 'Tomorrow')).rejects.toMatchObject({ code: 'conflict' })
    await expect(canvas.choose(other.id, 'x')).rejects.toMatchObject({ code: 'conflict' })
    await expect(canvas.choose('nope', 'x')).rejects.toMatchObject({ code: 'not_found' })
    expect((await canvas.cards('e1'))[0]?.choice).toBeNull()
  })

  it('places a card the agent built with a title and a document, and keeps a comment on any card, the last one winning', async () => {
    const built = await canvas.place({
      experimentId: 'e1',
      content: { kind: 'built', data: { title: 'Accepted lost', html: '<p>4 of 18</p>' } }
    })
    const prebuilt = await canvas.place({ experimentId: 'e1', content: CHOOSE })

    expect(built).toMatchObject({ kind: 'built', data: { title: 'Accepted lost' }, comment: null })
    await canvas.comment(built.id, 'Which two more were lost here?')
    const again = await canvas.comment(built.id, 'Never mind: which parts?')
    await canvas.comment(prebuilt.id, 'Why these options?')

    expect(again.comment).toBe('Never mind: which parts?')
    expect((await canvas.cards('e1')).map(({ comment }) => comment)).toEqual([
      'Never mind: which parts?',
      'Why these options?'
    ])
    await expect(canvas.comment('nope', 'x')).rejects.toMatchObject({ code: 'not_found' })
  })

  it('keeps the comment when the agent changes the card', async () => {
    const card = await canvas.place({ experimentId: 'e1', content: CHOOSE })
    await canvas.comment(card.id, 'Add a third option')

    const changed = await canvas.change({
      cardId: card.id,
      content: { kind: 'choose_one', data: { question: 'Again?', options: ['A', 'B', 'C'] } }
    })

    expect(changed.comment).toBe('Add a third option')
  })
})
