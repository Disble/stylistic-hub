import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createApplyFailureLog } from './apply-failure-log'

/** Fresh folder standing in for the hub's logs folder's parent. */
let dir: string
/** The log written to. */
let logFile: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-apply-failure-log-'))
  logFile = join(dir, 'logs', 'addin-apply-failures.log')
})

afterEach(() => rmSync(dir, { recursive: true, force: true }))

/** The JSON lines written so far. */
const lines = (file = logFile) =>
  readFileSync(file, 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line) as unknown)

describe('apply-failure log', () => {
  it('appends one JSON line per failure it receives, in order, with no switch to turn on', async () => {
    const log = createApplyFailureLog({ logFile })

    await Promise.all([log.write({ suggestionId: 'a' }), log.write({ suggestionId: 'b' })])

    expect(lines()).toEqual([{ suggestionId: 'a' }, { suggestionId: 'b' }])
  })

  it('moves a full file to .1.log, replacing the previous one, and starts a new file', async () => {
    const log = createApplyFailureLog({ logFile, maxBytes: 40 })
    const rotated = join(dir, 'logs', 'addin-apply-failures.1.log')

    for (const suggestionId of ['first', 'second', 'third', 'fourth', 'fifth'])
      await log.write({ suggestionId })

    // Each line is about 25 bytes: a write rotates once the file holds two (over 40 bytes).
    expect(lines(rotated)).toEqual([{ suggestionId: 'third' }, { suggestionId: 'fourth' }])
    expect(lines()).toEqual([{ suggestionId: 'fifth' }])
  })
})
