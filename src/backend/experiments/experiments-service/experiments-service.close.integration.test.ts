import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { experimentsOver } from '../../adapters/http/api-v1/__tests__/experiments'
import { openDatabase } from '../../adapters/sqlite/database'

/** The database of this test, closed before its folder goes. */
let opened: { db: DatabaseSync; dir: string } | undefined

afterEach(() => {
  if (opened?.db.isOpen) opened.db.close()
  if (opened) rmSync(opened.dir, { recursive: true, force: true })
})

/** A test planned for an experiment, as the repository stores it. */
function plannedTest(experimentId: string) {
  return {
    id: 't1',
    experimentId,
    analysisId: 'a1',
    parts: [{ chunkId: 'c1', part: 0 }],
    edits: [],
    watchedSuggestionId: null,
    estimate: { cost: 0.1, tokens: 10, requests: 1 }
  }
}

/** The service over a real file, with a record that holds nothing. */
function arrange() {
  const dir = mkdtempSync(join(tmpdir(), 'hub-experiments-service-'))
  const db = openDatabase(join(dir, 'stylistic.db'))
  opened = { db, dir }
  return experimentsOver(db)
}

describe('experiments service', () => {
  describe('close', () => {
    it('closes an open experiment, keeping its tests and its definition', async () => {
      const { service, repository } = arrange()
      const { id } = await service.open({ name: 'e' })
      repository.addTest(plannedTest(id))

      const closed = await service.close(id)

      expect(closed).toMatchObject({ id, state: 'closed', tests: [{ id: 't1', state: 'planned' }] })
      expect(await service.get(id)).toEqual(closed)
      expect(await service.list()).toEqual([expect.objectContaining({ id, state: 'closed' })])
    })

    it('refuses to close twice with a conflict, and an experiment that is not there with not_found', async () => {
      const { service } = arrange()
      const { id } = await service.open({ name: 'e' })
      await service.close(id)

      await expect(service.close(id)).rejects.toMatchObject({ code: 'conflict' })
      await expect(service.close('nope')).rejects.toMatchObject({ code: 'not_found' })
    })
  })

  describe('record', () => {
    it('is empty for a test that has not run, and rejects a test that is not there', async () => {
      const { service, repository } = arrange()
      const { id: experimentId } = await service.open({ name: 'e' })
      const test = plannedTest(experimentId)
      repository.addTest(test)

      expect(await service.record(test.id)).toEqual({
        analysisId: test.id,
        documentKey: null,
        spans: [],
        suggestions: []
      })
      await expect(service.record('nope')).rejects.toMatchObject({ code: 'not_found' })
    })
  })
})
