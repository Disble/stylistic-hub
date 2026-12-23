import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

// The addon that cannot load: a computer where DuckDB's native module is missing or does not fit.
vi.mock('@duckdb/node-api', () => {
  throw new Error('duckdb.node is not a valid Win32 application')
})

describe('createDuckDbRecorder, when DuckDB cannot load', () => {
  it('still builds, and the first span resolves with one log line', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'hub-recorder-'))
    const lines: string[] = []
    const { createDuckDbRecorder } = await import('./recorder')
    const recorder = createDuckDbRecorder({
      path: join(dir, 'observability.duckdb'),
      log: (line) => lines.push(line)
    })
    const span = {
      id: 's1',
      kind: 'local' as const,
      startedAt: '2026-12-18T10:00:00.000Z',
      endedAt: '2026-12-18T10:00:01.000Z'
    }

    await expect(recorder.recordSpan(span)).resolves.toBeUndefined()
    await expect(recorder.recordSpan(span)).resolves.toBeUndefined()

    expect(lines).toHaveLength(1)
    await recorder.close()
    rmSync(dir, { recursive: true, force: true })
  })
})
