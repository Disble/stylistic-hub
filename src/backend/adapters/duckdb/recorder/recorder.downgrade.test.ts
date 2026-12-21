import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Span } from '../../../ports/recorder'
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

/** The columns of the baseline `span` table, in their order: never one more. */
const BASELINE_COLUMNS = [
  'id',
  'analysis_id',
  'chunk_id',
  'part',
  'document_key',
  'step',
  'kind',
  'started_at',
  'ended_at',
  'first_token_at',
  'provider',
  'model',
  'fast_tier',
  'prompt_version',
  'response_id',
  'stop_reason',
  'error',
  'input_tokens',
  'output_tokens',
  'cache_read_tokens',
  'cache_write_tokens',
  'reasoning_tokens',
  'cost',
  'input_cost',
  'output_cost',
  'cache_read_cost',
  'cache_write_cost',
  'system',
  'input',
  'output'
]

/** The baseline `INSERT_SPAN` of a server from before the pictures fact: 30 positional values. */
const BASELINE_INSERT_SPAN = `
INSERT INTO span VALUES (
  $1, $2, $3, $4, $5, $6, $7,
  CAST($8 AS TIMESTAMPTZ), CAST($9 AS TIMESTAMPTZ), CAST($10 AS TIMESTAMPTZ),
  $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30
)`

/** The baseline 30 parameters, in the column order of the baseline table. */
const BASELINE_PARAMETERS = [
  'old-span',
  'a2',
  '0',
  0,
  'doc',
  'profile-chat',
  'model',
  '2026-12-18T11:00:00.000Z',
  '2026-12-18T11:00:05.000Z',
  null,
  'anthropic',
  'claude-x',
  false,
  'v1',
  'r1',
  'toolUse',
  null,
  100,
  20,
  0,
  0,
  null,
  0.5,
  0.2,
  0.3,
  0,
  0,
  'system',
  'prompt',
  '{}'
]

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
