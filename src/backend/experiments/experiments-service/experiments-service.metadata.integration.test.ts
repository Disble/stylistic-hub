import { describe, expect, it } from 'vitest'
import { arrange } from '../../adapters/openworkflow/__tests__/experiments-service-harness'

describe('experiments service metadata', () => {
  it('keeps the question the agent opens an experiment with, and none when it gives none', async () => {
    const { service } = await arrange()

    const asked = await service.open({ name: 'Voseo', question: 'Does it keep the voseo?' })
    const plain = await service.open({ name: 'Libre' })

    expect((await service.get(asked.id)).question).toBe('Does it keep the voseo?')
    expect((await service.get(plain.id)).question).toBeNull()
  })

  describe('setQuestion', () => {
    it('sets the question of an experiment the hub opened, keeping its problem, and answers the experiment', async () => {
      const { service, hubId, calls } = await arrange()
      const { id } = await service.open({ name: 'Fuistes', suggestionId: hubId })

      const asked = await service.setQuestion({ experimentId: id, question: 'Why does it keep fuistes?' })

      expect(asked).toMatchObject({
        id,
        question: 'Why does it keep fuistes?',
        problem: { suggestionId: hubId, analysisId: 'a1', chunkId: 'c1', part: 0 },
        state: 'open'
      })
      expect((await service.get(id)).question).toBe('Why does it keep fuistes?')
      expect(calls).toEqual([])
    })

    it('rejects an experiment that is not there as not_found, and changes nothing', async () => {
      const { service } = await arrange()
      const opened = await service.open({ name: 'Voseo' })

      await expect(service.setQuestion({ experimentId: 'nope', question: 'x' })).rejects.toMatchObject({
        name: 'Problem',
        code: 'not_found',
        message: 'No experiment nope.'
      })
      expect(await service.list()).toEqual([opened])
    })
  })

  it('keeps what the agent expects of the test', async () => {
    const { service } = await arrange()
    const { id: experimentId } = await service.open({ name: 'e' })

    const planned = await service.plan({
      experimentId,
      analysisId: 'a1',
      parts: 'all',
      expects: 'The accepted fuiste stays.'
    })

    expect((await service.get(experimentId)).tests[0]?.expects).toBe('The accepted fuiste stays.')
    expect(planned.expects).toBe('The accepted fuiste stays.')
  })

  it('keeps what the agent expected of the first test', async () => {
    const { service } = await arrange()
    const { id: experimentId } = await service.open({ name: 'e' })
    const first = await service.plan({ experimentId, analysisId: 'a1', parts: 'all', expects: 'Fewer.' })

    const again = await service.repeat(first.id)

    expect(again.expects).toBe('Fewer.')
  })
})
