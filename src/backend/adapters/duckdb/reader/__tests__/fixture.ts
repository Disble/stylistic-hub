import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach } from 'vitest'
import type { Span, SuggestionRecord } from '../../../../ports/recorder'
import { createDuckDbFile } from '../../file'
import { createDuckDbRecorder } from '../../recorder'
import type { DuckDbRecorder } from '../../recorder'
import { createDuckDbReader } from '../reader'

/** A model request of correction; every figure is set by the test that reads it. */
export function modelSpan(id: string, fields: Partial<Span>): Span {
  return {
    id,
    kind: 'model',
    step: 'correction',
    startedAt: '2026-12-10T10:00:00.000Z',
    endedAt: '2026-12-10T10:00:04.000Z',
    ...fields
  }
}

/** A suggestion a part saved, with the case and origin the model gave it. */
export function saved(id: string, fields: Partial<SuggestionRecord>): SuggestionRecord {
  return {
    id,
    analysisId: 'a1',
    chunkId: '0',
    part: 0,
    position: 0,
    category: 'gramatica',
    severity: 'high',
    case: 'error',
    origin: 'model',
    body: '{"anchor":"voseo"}',
    ...fields
  }
}

/**
 * A folder of its own for each test, the recorder and the reader over one shared file in it, and the way to
 * fill the file the test reads. Call it once in the describe block that needs it.
 */
export function useReaderFile() {
  /** Fresh folder, outside the worktree, for each test's file. */
  let dir = ''
  /** What the test opened, closed after it so the folder can be removed. */
  let opened: DuckDbRecorder[] = []

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'hub-reader-'))
    opened = []
  })

  afterEach(async () => {
    await Promise.all(opened.map((recorder) => recorder.close()))
    rmSync(dir, { recursive: true, force: true })
  })

  return () => {
    const path = join(dir, 'observability.duckdb')
    const file = createDuckDbFile({ path })
    const recorder = createDuckDbRecorder({ path, log: () => {}, file })
    opened.push(recorder)
    return { dir, path, file, recorder, reader: createDuckDbReader({ path, file }) }
  }
}
