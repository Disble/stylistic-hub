import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createDuckDbFile } from '../file'
import { createDuckDbRecorder } from '../recorder'
import { createDuckDbReader } from './reader'
import { fill } from './__tests__/fill'
import { modelSpan, useReaderFile } from './__tests__/fixture'

/** Gives each test its file, recorder and reader. */
const setup = useReaderFile()

/** What the totals are when nothing was recorded. */
const ZERO_TOTALS = {
  requests: 0,
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  reasoningTokens: 0,
  cost: 0,
  suggestions: 0,
  accepted: 0,
  rejected: 0,
  analyses: 0
}

describe('createDuckDbReader, when there is no file', () => {
  it('answers empty results to every read and creates no file', async () => {
    const { reader, path } = setup()
    const paging = { limit: 50, offset: 0 }

    expect(await reader.totals({})).toEqual(ZERO_TOTALS)
    expect(await reader.breakdown({}, 'model')).toEqual([])
    expect(await reader.series({})).toEqual([])
    expect(await reader.analyses({}, {}, paging)).toEqual({ items: [], total: 0 })
    expect(await reader.requests({}, {}, paging)).toEqual({
      items: [],
      total: 0,
      cost: 0,
      tokens: 0,
      suggestions: 0,
      rejected: 0
    })
    expect(await reader.suggestions({}, {}, paging)).toEqual({
      items: [],
      total: 0,
      requests: 0,
      analyses: 0
    })
    expect(await reader.analysis('a1')).toBeUndefined()

    expect(existsSync(path)).toBe(false)
  })

  it('rejects when the file exists and DuckDB cannot read it', async () => {
    const { reader, path } = setup()
    writeFileSync(path, 'this is not a DuckDB file, and it is long enough to be read as a header '.repeat(40))

    await expect(reader.totals({})).rejects.toThrow()
  })
})

describe('createDuckDbReader, sharing the file with the recorder', () => {
  it('reads what the recorder wrote through the one open file, and what it writes next', async () => {
    const { reader, recorder } = setup()
    await recorder.recordSpan(modelSpan('s1', { inputTokens: 10 }))

    expect((await reader.totals({})).inputTokens).toBe(10)

    await recorder.recordSpan(modelSpan('s2', { inputTokens: 5 }))

    expect((await reader.totals({})).inputTokens).toBe(15)
  })

  it('opens a file an earlier run left, without any recorder having written to it', async () => {
    const { dir, path, recorder } = setup()
    await recorder.recordSpan(modelSpan('s1', { inputTokens: 10 }))
    await recorder.close()

    const file = createDuckDbFile({ path })
    const later = createDuckDbRecorder({ path: join(dir, 'unused.duckdb'), log: () => {}, file })
    try {
      expect((await createDuckDbReader({ path, file }).totals({})).requests).toBe(1)
    } finally {
      await later.close()
    }
  })
})

describe('createDuckDbReader totals', () => {
  it('adds up the model requests and the suggestions, counting the latest decision of each', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    expect(await reader.totals({})).toEqual({
      requests: 4,
      inputTokens: 400,
      outputTokens: 180,
      cacheReadTokens: 10,
      cacheWriteTokens: 5,
      reasoningTokens: 7,
      cost: 1.8,
      suggestions: 5,
      accepted: 1,
      rejected: 2,
      analyses: 3
    })
  })

  it.each([
    ['from, which leaves out what started before it', { from: '2026-12-11T00:00:00.000Z' }, 2, 1],
    ['to, which leaves out what started at it', { to: '2026-12-10T10:01:00.000Z' }, 1, 2],
    ['step', { step: 'instructions' }, 1, 0],
    ['model', { model: 'm-small' }, 1, 1],
    ['document', { documentKey: 'doc-2' }, 2, 1],
    ['prompt version', { promptVersion: 'p1' }, 3, 3],
    ['case, which keeps the requests that wrote one', { case: 'error' as const }, 2, 2]
  ])('filters by %s', async (_name, filter, requests, suggestions) => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const totals = await reader.totals(filter)

    expect([totals.requests, totals.suggestions]).toEqual([requests, suggestions])
  })
})

describe('createDuckDbReader breakdown', () => {
  it('groups the requests and the suggestions per value, with the period before', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const rows = await reader.breakdown(
      { from: '2026-12-11T00:00:00.000Z', to: '2026-12-12T00:00:00.000Z' },
      'model'
    )

    expect(rows).toEqual([
      {
        key: 'm-big',
        requests: 2,
        tokens: 130,
        cost: expect.closeTo(0.3, 9),
        suggestions: 1,
        accepted: 0,
        rejected: 1,
        firstSeen: '2026-12-10T10:00:00.000Z',
        lastSeen: '2026-12-11T09:01:00.000Z',
        step: null,
        previous: { requests: 1, tokens: 165, cost: 0.5, suggestions: 2, accepted: 0, rejected: 1 }
      }
    ])
  })

  it('gives zeros as the previous figures of a value the period before never had', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const rows = await reader.breakdown(
      { from: '2026-12-10T00:00:00.000Z', to: '2026-12-11T00:00:00.000Z' },
      'model'
    )

    expect(rows.map((row) => [row.key, row.requests, row.tokens, row.previous])).toEqual([
      ['m-small', 1, 300, { requests: 0, tokens: 0, cost: 0, suggestions: 0, accepted: 0, rejected: 0 }],
      ['m-big', 1, 165, { requests: 0, tokens: 0, cost: 0, suggestions: 0, accepted: 0, rejected: 0 }]
    ])
  })

  it('has no previous figures when the period has no start or no end', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const open = await reader.breakdown({ from: '2026-12-10T00:00:00.000Z' }, 'model')

    expect(open.map((row) => row.previous)).toEqual([null, null])
  })

  it.each([
    ['step', ['correction', 'instructions']],
    ['document', ['doc-1', 'doc-2']],
    ['promptVersion', ['p1', 'p2']]
  ] as const)('groups by %s', async (by, keys) => {
    const { reader, recorder } = setup()
    await fill(recorder)

    expect(
      (await reader.breakdown({}, by))
        .map((row) => row.key)
        .filter((key) => key !== null)
        .sort()
    ).toEqual(keys)
  })

  it('counts suggestions, and no request, when grouping by case, a suggestion with no case under null', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const rows = await reader.breakdown({}, 'case')

    expect(
      rows.map((row) => [row.key, row.requests, row.tokens, row.suggestions, row.accepted]).sort()
    ).toEqual([
      [null, 0, 0, 1, 0],
      ['error', 0, 0, 2, 1],
      ['mejora', 0, 0, 1, 0],
      ['variante', 0, 0, 1, 0]
    ])
  })

  it('puts the suggestions kept from before the record under a null model', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const rows = await reader.breakdown({}, 'model')

    expect(rows.find((row) => row.key === null)).toMatchObject({ requests: 0, suggestions: 1 })
  })
})

describe('createDuckDbReader breakdown, what the record knows of a value', () => {
  it('counts the rejected suggestions and gives the day a value was first seen, whatever the period', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const rows = await reader.breakdown({ from: '2026-12-11T00:00:00.000Z' }, 'model')

    expect(rows.map((row) => [row.key, row.rejected, row.firstSeen, row.lastSeen])).toEqual([
      ['m-big', 1, '2026-12-10T10:00:00.000Z', '2026-12-11T09:01:00.000Z']
    ])
  })

  it('names the step each prompt version ran in, the one with most requests, and no step for another dimension', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const versions = await reader.breakdown({}, 'promptVersion')
    const models = await reader.breakdown({}, 'model')

    expect(Object.fromEntries(versions.map((row) => [row.key, [row.step, row.lastSeen]]))).toEqual({
      p1: ['correction', '2026-12-11T09:01:00.000Z'],
      p2: ['correction', '2026-12-10T10:01:00.000Z'],
      null: [null, null]
    })
    expect(models.map((row) => row.step)).toEqual([null, null, null])
  })

  it('has no first sight for a case, which no request has', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    const rows = await reader.breakdown({}, 'case')

    expect(rows.map((row) => [row.firstSeen, row.lastSeen, row.step])).toEqual(
      Array.from({ length: 4 }, () => [null, null, null])
    )
  })
})

describe('createDuckDbReader series', () => {
  it('adds up the model requests per day, leaving out the local steps', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    expect(await reader.series({})).toEqual([
      {
        day: '2026-12-10',
        inputTokens: 300,
        cacheReadTokens: 10,
        outputTokens: 150,
        cost: 1.5,
        inputCost: expect.closeTo(0.6, 9),
        cacheReadCost: expect.closeTo(0.03, 9),
        outputCost: expect.closeTo(0.85, 9)
      },
      {
        day: '2026-12-11',
        inputTokens: 100,
        cacheReadTokens: 0,
        outputTokens: 30,
        cost: expect.closeTo(0.3, 9),
        inputCost: expect.closeTo(0.16, 9),
        cacheReadCost: 0,
        outputCost: expect.closeTo(0.14, 9)
      }
    ])
  })

  it('keeps to the filters', async () => {
    const { reader, recorder } = setup()
    await fill(recorder)

    expect((await reader.series({ model: 'm-small' })).map((row) => row.day)).toEqual(['2026-12-10'])
  })
  it('puts a request in the day it started on this computer, not in UTC', async () => {
    const { reader, recorder } = setup()
    // 22:51 on Dec 18 in Ecuador is 03:51 on Dec 19 in UTC: the day depends on the zone.
    const startedAt = '2026-12-19T03:51:00.000Z'
    await recorder.recordSpan(
      modelSpan('late', { startedAt, endedAt: '2026-12-19T03:51:04.000Z', inputTokens: 5 })
    )
    const local = new Date(startedAt)
    const day = [local.getFullYear(), local.getMonth() + 1, local.getDate()]
      .map((part) => String(part).padStart(2, '0'))
      .join('-')

    expect((await reader.series({})).map((row) => row.day)).toEqual([day])
  })
})
