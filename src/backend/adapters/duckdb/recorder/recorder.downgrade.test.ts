import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Span } from '../../../ports/recorder'
import { BASELINE_COLUMNS, BASELINE_INSERT_SPAN, BASELINE_PARAMETERS } from '../__tests__/span-baseline'
import { createDuckDbFile } from '../file'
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
})
