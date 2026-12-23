import { DuckDBInstance } from '@duckdb/node-api'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Span, SuggestionRecord } from '../../../ports/recorder'
import { createDuckDbRecorder } from './recorder'
import type { DuckDbRecorder } from './recorder.types'

/** Fresh folder, outside the worktree, for each test's file. */
let dir: string
/** Recorders a test opened, closed after it so the folder can be removed. */
let open: DuckDbRecorder[]

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-recorder-'))
  open = []
})

afterEach(async () => {
  await Promise.all(open.map((recorder) => recorder.close()))
  rmSync(dir, { recursive: true, force: true })
})

/** A recorder over `path`, closed after the test. */
function recorderAt(path: string, log: (message: string) => void = () => {}): DuckDbRecorder {
  const recorder = createDuckDbRecorder({ path, log })
  open.push(recorder)
  return recorder
}

/** A span with every column set. */
const full: Span = {
  id: 's1',
  analysisId: 'a1',
  chunkId: '0',
  part: 2,
  documentKey: 'doc',
  step: 'correction',
  kind: 'model',
  startedAt: '2026-12-18T10:00:00.000Z',
  endedAt: '2026-12-18T10:00:05.500Z',
  firstTokenAt: '2026-12-18T10:00:01.250Z',
  provider: 'anthropic',
  model: 'claude-x',
  fastTier: true,
  promptVersion: 'abc123',
  responseId: 'resp-1',
  stopReason: 'toolUse',
  error: 'none \u00f1',
  inputTokens: 1200,
  outputTokens: 340,
  cacheReadTokens: 1000,
  cacheWriteTokens: 50,
  reasoningTokens: 70,
  cost: 0.0123,
  inputCost: 0.004,
  outputCost: 0.005,
  cacheReadCost: 0.0003,
  cacheWriteCost: 0.0002,
  system: 'system text',
  input: 'prompt text',
  output: '{"suggestions":[]}',
  images: true
}

/** A suggestion a part saved. */
const saved: SuggestionRecord = {
  id: 'g1',
  analysisId: 'a1',
  chunkId: '0',
  part: 2,
  position: 0,
  category: 'gramatica',
  severity: 'high',
  case: 'error',
  origin: 'model',
  body: '{}'
}

/** The rows a query returns as JSON-friendly objects, read through a second connection after the writer closed. */
async function read(path: string, sql: string): Promise<Record<string, unknown>[]> {
  const instance = await DuckDBInstance.create(path)
  try {
    const connection = await instance.connect()
    const reader = await connection.runAndReadAll(sql)
    // Closed with the instance, or the file stays taken for the next read.
    connection.closeSync()
    return reader.getRowObjectsJson() as Record<string, unknown>[]
  } finally {
    instance.closeSync()
  }
}

/** Every row of `span`, with its times as text. */
function readSpans(path: string): Promise<Record<string, unknown>[]> {
  return read(
    path,
    `SELECT id, analysis_id, chunk_id, part, document_key, step, kind,
              strftime(started_at AT TIME ZONE 'UTC', '%Y-%m-%dT%H:%M:%S.%g') AS started_at,
              strftime(ended_at AT TIME ZONE 'UTC', '%Y-%m-%dT%H:%M:%S.%g') AS ended_at,
              strftime(first_token_at AT TIME ZONE 'UTC', '%Y-%m-%dT%H:%M:%S.%g') AS first_token_at,
              provider, model, fast_tier, prompt_version, response_id, stop_reason, error,
              input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, reasoning_tokens,
              cost, input_cost, output_cost, cache_read_cost, cache_write_cost, system, input, output
       FROM span ORDER BY id`
  )
}

describe('createDuckDbRecorder', () => {
  it('reads back a span with every column intact, and nulls for what it left out', async () => {
    const path = join(dir, 'observability.duckdb')
    const recorder = recorderAt(path)
    await recorder.recordSpan(full)
    await recorder.recordSpan({
      id: 's2',
      step: 'save',
      kind: 'local',
      startedAt: full.startedAt,
      endedAt: full.endedAt
    })
    await recorder.close()

    const [first, second] = await readSpans(path)
    expect(first).toEqual({
      id: 's1',
      analysis_id: 'a1',
      chunk_id: '0',
      part: 2,
      document_key: 'doc',
      step: 'correction',
      kind: 'model',
      started_at: '2026-12-18T10:00:00.000',
      ended_at: '2026-12-18T10:00:05.500',
      first_token_at: '2026-12-18T10:00:01.250',
      provider: 'anthropic',
      model: 'claude-x',
      fast_tier: true,
      prompt_version: 'abc123',
      response_id: 'resp-1',
      stop_reason: 'toolUse',
      error: 'none \u00f1',
      input_tokens: 1200,
      output_tokens: 340,
      cache_read_tokens: 1000,
      cache_write_tokens: 50,
      reasoning_tokens: 70,
      cost: 0.0123,
      input_cost: 0.004,
      output_cost: 0.005,
      cache_read_cost: 0.0003,
      cache_write_cost: 0.0002,
      system: 'system text',
      input: 'prompt text',
      output: '{"suggestions":[]}'
    })
    expect(second).toMatchObject({
      id: 's2',
      analysis_id: null,
      part: null,
      fast_tier: null,
      cost: null,
      input_cost: null,
      output: null
    })
  })

  it('keeps the span table as it was on a file recorded before the pictures side table, which it adds for a new span', async () => {
    const path = join(dir, 'observability.duckdb')
    // A file as the recorder wrote it before the pictures side table existed.
    const earlier = await DuckDBInstance.create(path)
    const connection = await earlier.connect()
    await connection.run(`CREATE TABLE span (
      id VARCHAR, analysis_id VARCHAR, chunk_id VARCHAR, part INTEGER, document_key VARCHAR, step VARCHAR,
      kind VARCHAR, started_at TIMESTAMPTZ, ended_at TIMESTAMPTZ, first_token_at TIMESTAMPTZ, provider VARCHAR,
      model VARCHAR, fast_tier BOOLEAN, prompt_version VARCHAR, response_id VARCHAR, stop_reason VARCHAR,
      error VARCHAR, input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER,
      reasoning_tokens INTEGER, cost DOUBLE, input_cost DOUBLE, output_cost DOUBLE, cache_read_cost DOUBLE,
      cache_write_cost DOUBLE, system VARCHAR, input VARCHAR, output VARCHAR)`)
    await connection.run(`CREATE TABLE suggestion (
      id VARCHAR PRIMARY KEY, analysis_id VARCHAR, chunk_id VARCHAR, part INTEGER, position INTEGER,
      category VARCHAR, severity VARCHAR, "case" VARCHAR, origin VARCHAR, body VARCHAR)`)
    await connection.run(`INSERT INTO span (id, kind, step) VALUES ('old', 'model', 'correction')`)
    connection.closeSync()
    earlier.closeSync()

    const recorder = recorderAt(path)
    await recorder.recordSpan({ ...full, id: 's1' })
    await recorder.recordSpan({ ...full, id: 's2', images: null })
    await recorder.close()

    expect(await read(path, 'SELECT id FROM span ORDER BY id')).toEqual([
      { id: 'old' },
      { id: 's1' },
      { id: 's2' }
    ])
    // Only the span whose recorder knew whether it carried pictures has a row there; the two before it stay unknown.
    expect(await read(path, 'SELECT span_id, images FROM span_images ORDER BY span_id')).toEqual([
      { span_id: 's1', images: true }
    ])
  })

  it('creates no file when constructed, and creates it with the first span', async () => {
    const path = join(dir, 'observability.duckdb')
    const recorder = recorderAt(path)
    expect(existsSync(path)).toBe(false)
    await recorder.recordSpan(full)
    expect(existsSync(path)).toBe(true)
  })

  it('keeps the earlier spans when a second recorder opens the same file', async () => {
    const path = join(dir, 'observability.duckdb')
    const before = recorderAt(path)
    await before.recordSpan(full)
    await before.close()

    const after = recorderAt(path)
    await after.recordSpan({ ...full, id: 's3' })
    await after.close()

    expect((await readSpans(path)).map((row) => row.id)).toEqual(['s1', 's3'])
  })

  it('reads back the suggestions and the decision it was given', async () => {
    const path = join(dir, 'observability.duckdb')
    const recorder = recorderAt(path)
    const body = '{"type":"comment-only","anchor":"ma\u00f1ana"}'

    await recorder.recordSuggestions([
      {
        id: 'g1',
        analysisId: 'a1',
        chunkId: '0',
        part: 2,
        position: 0,
        category: 'gramatica',
        severity: 'high',
        case: 'error',
        origin: 'model',
        body
      },
      {
        id: 'g2',
        analysisId: 'a1',
        chunkId: '0',
        part: 2,
        position: 1,
        category: 'ortografia',
        severity: 'low',
        case: null,
        origin: 'static',
        body: '{}'
      }
    ])
    await recorder.recordSuggestions([])
    await recorder.recordDecision({
      id: 'd1',
      suggestionId: 'g1',
      action: 'reject',
      hasComment: true,
      createdAt: '2026-12-18T10:00:00.000Z'
    })
    await recorder.close()

    expect(await read(path, 'SELECT * FROM suggestion ORDER BY id')).toEqual([
      {
        id: 'g1',
        analysis_id: 'a1',
        chunk_id: '0',
        part: 2,
        position: 0,
        category: 'gramatica',
        severity: 'high',
        case: 'error',
        origin: 'model',
        body
      },
      {
        id: 'g2',
        analysis_id: 'a1',
        chunk_id: '0',
        part: 2,
        position: 1,
        category: 'ortografia',
        severity: 'low',
        case: null,
        origin: 'static',
        body: '{}'
      }
    ])
    expect(
      await read(
        path,
        `SELECT id, suggestion_id, action, has_comment,
                strftime(created_at AT TIME ZONE 'UTC', '%Y-%m-%dT%H:%M:%S.%g') AS created_at FROM decision`
      )
    ).toEqual([
      {
        id: 'd1',
        suggestion_id: 'g1',
        action: 'reject',
        has_comment: true,
        created_at: '2026-12-18T10:00:00.000'
      }
    ])
  })

  it('loads what the hub database already held when it creates the tables, once, and never twice by id', async () => {
    const path = join(dir, 'observability.duckdb')
    const old = { ...saved, id: 'g0', origin: null }
    const decided = {
      id: 'd0',
      suggestionId: 'g0',
      action: 'accept',
      hasComment: false,
      createdAt: full.startedAt
    }
    const history = () => ({ suggestions: [old, saved], decisions: [decided] })
    const first = createDuckDbRecorder({ path, log: () => {}, history })

    // The part being saved is already in the hub database when the file opens, so it comes twice.
    await first.recordSuggestions([saved])
    await first.recordDecision(decided)
    await first.close()
    // Another start of the backend: the tables are there, so nothing is loaded again.
    const second = createDuckDbRecorder({
      path,
      log: () => {},
      history: () => ({ suggestions: [{ ...saved, id: 'g9' }], decisions: [] })
    })
    await second.recordSpan(full)
    await second.close()

    expect(await read(path, 'SELECT id, origin FROM suggestion ORDER BY id')).toEqual([
      { id: 'g0', origin: null },
      { id: 'g1', origin: 'model' }
    ])
    expect(await read(path, 'SELECT id FROM decision')).toEqual([{ id: 'd0' }])
  })

  it('records nothing, with one log line, when the history cannot be read', async () => {
    const path = join(dir, 'observability.duckdb')
    const lines: string[] = []
    const recorder = createDuckDbRecorder({
      path,
      log: (line) => lines.push(line),
      history: () => {
        throw new Error('database is locked')
      }
    })

    await expect(recorder.recordSpan(full)).resolves.toBeUndefined()
    await recorder.close()

    expect(lines).toHaveLength(1)
    // The tables were not left half made: the next start loads the history again.
    const next = createDuckDbRecorder({
      path,
      log: () => {},
      history: () => ({ suggestions: [saved], decisions: [] })
    })
    await next.recordSpan(full)
    await next.close()
    expect(await read(path, 'SELECT id FROM suggestion')).toEqual([{ id: 'g1' }])
  })

  it('resolves and logs one line, once, when the file cannot be opened', async () => {
    const path = join(dir, 'a-folder')
    mkdirSync(path)
    const lines: string[] = []
    const recorder = recorderAt(path, (line) => lines.push(line))

    // Two at once, as the parts of an analysis write, then one more.
    await expect(Promise.all([recorder.recordSpan(full), recorder.recordSpan(full)])).resolves.toBeDefined()
    expect(lines).toHaveLength(1)
    await expect(recorder.recordSpan(full)).resolves.toBeUndefined()
    expect(lines).toHaveLength(1)
  })
})
