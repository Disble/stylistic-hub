import { describe, expect, it } from 'vitest'
import { experimentsOver } from '../../adapters/http/api-v1/__tests__/experiments'
import { useTempDatabase } from '../../adapters/sqlite/hub-database.test.helpers'
import { newTest } from './experiments-service.test.helpers'

/** Fresh hub database file, outside the worktree, for each test. */
const hub = useTempDatabase('experiments-service')

/** The service over a real file, with a record that holds nothing. */
function arrange() {
  return experimentsOver(hub.open())
}

describe('experiments service', () => {
  describe('close', () => {
    it('closes an open experiment, keeping its tests and its definition', async () => {
      const { service, repository } = arrange()
      const { id } = await service.open({ name: 'e' })
      repository.addTest(newTest({ experimentId: id }))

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
      const test = newTest({ experimentId })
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
