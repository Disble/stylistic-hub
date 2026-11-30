import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createLocateFailureLog } from './locate-failure-log'

/** Fresh folder standing in for the hub's userData, with its logs folder inside. */
let dir: string
/** The switch's settings file in that folder. */
let settingsFile: string
/** The log the switch governs. */
let logFile: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-locate-failure-log-'))
  settingsFile = join(dir, 'diagnostics.json')
  logFile = join(dir, 'logs', 'addin-locate-failures.log')
})

afterEach(() => rmSync(dir, { recursive: true, force: true }))

/** The JSON lines written so far. */
const lines = (file = logFile) =>
  readFileSync(file, 'utf8')
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line) as unknown)

describe('locate-failure log', () => {
  it('is off by default and writes nothing while off', async () => {
    const log = createLocateFailureLog({ settingsFile, logFile })

    await log.write({ suggestionId: 'a' })

    expect(await log.enabled()).toBe(false)
    expect(existsSync(logFile)).toBe(false)
  })

  it('once turned on, appends one JSON line per failure, and remembers the choice across restarts', async () => {
    await createLocateFailureLog({ settingsFile, logFile }).setEnabled(true)
    const log = createLocateFailureLog({ settingsFile, logFile })

    await Promise.all([log.write({ suggestionId: 'a' }), log.write({ suggestionId: 'b' })])

    expect(await log.enabled()).toBe(true)
    expect(lines()).toEqual([{ suggestionId: 'a' }, { suggestionId: 'b' }])
  })

  it('stops writing when turned off again', async () => {
    const log = createLocateFailureLog({ settingsFile, logFile })
    await log.setEnabled(true)
    await log.write({ suggestionId: 'a' })

    await log.setEnabled(false)
    await log.write({ suggestionId: 'b' })

    expect(await createLocateFailureLog({ settingsFile, logFile }).enabled()).toBe(false)
    expect(lines()).toEqual([{ suggestionId: 'a' }])
  })

  it('treats an unreadable settings file as off', async () => {
    writeFileSync(settingsFile, '{not json')
    const log = createLocateFailureLog({ settingsFile, logFile })

    await log.write({ suggestionId: 'a' })

    expect(await log.enabled()).toBe(false)
    expect(existsSync(logFile)).toBe(false)
  })

  it('moves a full file to .1.log, replacing the previous one, and starts a new file', async () => {
    const log = createLocateFailureLog({ settingsFile, logFile, maxBytes: 40 })
    const rotated = join(dir, 'logs', 'addin-locate-failures.1.log')
    await log.setEnabled(true)

    for (const suggestionId of ['first', 'second', 'third', 'fourth', 'fifth'])
      await log.write({ suggestionId })

    // Each line is about 25 bytes: a write rotates once the file holds two (over 40 bytes).
    expect(lines(rotated)).toEqual([{ suggestionId: 'third' }, { suggestionId: 'fourth' }])
    expect(lines()).toEqual([{ suggestionId: 'fifth' }])
  })
})
