import { DuckDBInstance } from '@duckdb/node-api'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Span } from '../../../ports/recorder'
import { BASELINE_COLUMNS, BASELINE_INSERT_SPAN, BASELINE_PARAMETERS } from '../__tests__/span-baseline'
import { createDuckDbFile } from '../file'
import { createDuckDbReader } from '../reader'
import { createDuckDbRecorder } from './recorder'
import type { DuckDbRecorder } from './recorder.types'

/** Fresh folder, outside the worktree, for each test's file. */
let dir: string
/** Recorders a test opened, closed after it so the folder can be removed. */
let open: DuckDbRecorder[]

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-recorder-downgrade-'))
  open = []
})

afterEach(async () => {
  await Promise.all(open.map((recorder) => recorder.close()))
  rmSync(dir, { recursive: true, force: true })
})

/** One model request of the candidate, with the pictures fact it records for new spans. */
const SPAN: Span = {
  id: 'new-span',
  analysisId: 'a1',
  chunkId: '0',
  part: 0,
  documentKey: 'doc',
  step: 'profile-chat',
  kind: 'model',
  startedAt: '2026-12-18T10:00:00.000Z',
  endedAt: '2026-12-18T10:00:05.500Z',
  system: 'system text',
  input: 'prompt text',
  output: '{}',
  images: false
}

describe('a candidate file opened and written by an older server', () => {
  it('keeps the baseline span table so the older server’s 30-value insert still lands after a candidate span', async () => {
    const path = join(dir, 'observability.duckdb')
    const recorder = createDuckDbRecorder({ path, log: () => {} })
    open.push(recorder)
    await recorder.recordSpan(SPAN)
    await recorder.close()

    const file = createDuckDbFile({ path })
    const { connection } = await file.open()
    const columns = (
      await connection.runAndReadAll(
        `SELECT column_name FROM information_schema.columns
         WHERE table_name = 'span' ORDER BY ordinal_position`
      )
    ).getRowObjectsJson() as { column_name: string }[]
    await connection.run(BASELINE_INSERT_SPAN, BASELINE_PARAMETERS)
    const [count] = (
      await connection.runAndReadAll('SELECT CAST(count(*) AS INTEGER) AS n FROM span')
    ).getRowObjectsJson() as { n: number }[]
    await file.close()

    expect(columns.map((column) => column.column_name)).toEqual(BASELINE_COLUMNS)
    expect(count).toEqual({ n: 2 })
  })

  it('keeps the beta.3 decision table so old SQL writes after the new Hub closes, preserving proposals', async () => {
    const path = join(dir, 'observability.duckdb')
    const oldFile = await DuckDBInstance.create(path)
    const oldConnection = await oldFile.connect()
    await oldConnection.run(`CREATE TABLE decision (
      id VARCHAR PRIMARY KEY,
      suggestion_id VARCHAR,
      action VARCHAR,
      has_comment BOOLEAN,
      created_at TIMESTAMPTZ
    )`)
    await oldConnection.run(
      "INSERT INTO decision VALUES ('d0', 'g0', 'accept', false, CAST('2026-01-01T00:00:00Z' AS TIMESTAMPTZ))"
    )
    oldConnection.closeSync()
    oldFile.closeSync()

    const file = createDuckDbFile({ path })
    const recorder = createDuckDbRecorder({ path, log: () => {}, file })
    await recorder.recordSuggestions([
      {
        id: 'g1',
        analysisId: 'a1',
        chunkId: '0',
        part: 0,
        position: 0,
        category: 'gramatica',
        severity: 'high',
        case: null,
        origin: 'model',
        body: '{"anchor":"celeste","suggestedText":"celeste"}'
      }
    ])
    await recorder.recordDecision({
      id: 'd1',
      suggestionId: 'g1',
      action: 'accept',
      hasComment: false,
      createdAt: '2026-12-18T10:00:00.000Z',
      proposal: { text: 'turquesa', origin: 'alternative' }
    })
    await recorder.close()

    const downgraded = await DuckDBInstance.create(path)
    const downgradedConnection = await downgraded.connect()
    await downgradedConnection.run(
      "INSERT INTO decision VALUES ('d2', 'g2', 'reject', true, CAST('2026-12-18T11:00:00Z' AS TIMESTAMPTZ))"
    )
    const columns = (
      await downgradedConnection.runAndReadAll(
        `SELECT column_name FROM information_schema.columns
         WHERE table_name = 'decision' ORDER BY ordinal_position`
      )
    ).getRowObjectsJson() as { column_name: string }[]
    const rows = (
      await downgradedConnection.runAndReadAll('SELECT id FROM decision ORDER BY id')
    ).getRowObjectsJson() as { id: string }[]
    downgradedConnection.closeSync()
    downgraded.closeSync()

    const readerFile = createDuckDbFile({ path })
    const reader = createDuckDbReader({ path, file: readerFile })
    const { items } = await reader.suggestions({}, {}, { limit: 50, offset: 0 })
    await readerFile.close()

    expect(columns.map((column) => column.column_name)).toEqual([
      'id',
      'suggestion_id',
      'action',
      'has_comment',
      'created_at'
    ])
    expect(rows.map((row) => row.id)).toEqual(['d0', 'd1', 'd2'])
    expect(items.find((item) => item.id === 'g1')?.body).toEqual({
      anchor: 'celeste',
      suggestedText: 'turquesa'
    })
  })
})
