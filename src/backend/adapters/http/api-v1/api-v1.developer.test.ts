import { describe, expect, it } from 'vitest'
import { useApiV1 } from './__tests__/harness'

describe('API v1 developer switches and agent connection', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  describe('developer switches', () => {
    it('are both off by default', async () => {
      const { send } = await setup()

      const response = await send('GET', '/developer/switches')

      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ metrics: false, experiments: false })
    })

    it('save one switch at a time and answer as the read does', async () => {
      const { send } = await setup()

      const metrics = await send('PUT', '/developer/switches', { metrics: true })
      const experiments = await send('PUT', '/developer/switches', { experiments: true })

      expect(metrics.status).toBe(200)
      expect(await metrics.json()).toEqual({ metrics: true, experiments: false })
      expect(await experiments.json()).toEqual({ metrics: true, experiments: true })
      expect(await (await send('GET', '/developer/switches')).json()).toEqual({
        metrics: true,
        experiments: true
      })
      expect(await (await send('PUT', '/developer/switches', { metrics: false })).json()).toEqual({
        metrics: false,
        experiments: true
      })
    })

    it.each([
      ['a switch that is not a boolean', { metrics: 'yes' }],
      ['a null switch', { experiments: null }],
      ['an unknown field', { metrics: true, extra: true }]
    ])('refuse %s with a validation problem and keep the switches', async (_, body) => {
      const { send } = await setup()

      const response = await send('PUT', '/developer/switches', body)

      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ code: 'validation_failed' })
      expect(await (await send('GET', '/developer/switches')).json()).toEqual({
        metrics: false,
        experiments: false
      })
    })

    it('leave fast mode and the correction instructions as they were', async () => {
      const { send } = await setup()
      await send('PUT', '/preferences/fast-mode', { enabled: true })
      await send('PUT', '/preferences', { correctionInstructions: 'Respeta el voseo' })

      await send('PUT', '/developer/switches', { experiments: true })

      expect(await (await send('GET', '/preferences/fast-mode')).json()).toMatchObject({ enabled: true })
      expect(await (await send('GET', '/preferences')).json()).toMatchObject({
        correctionInstructions: 'Respeta el voseo'
      })
    })
  })

  describe('the agent connection', () => {
    it('has no last request until an agent calls the MCP endpoint', async () => {
      const { send } = await setup()

      const response = await send('GET', '/observability/agent')

      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ lastRequestAt: null })
    })

    it('reports the instant of the last request the hub recorded', async () => {
      const { send, agent } = await setup()

      agent.record()

      const body = (await (await send('GET', '/observability/agent')).json()) as { lastRequestAt: string }
      expect(body.lastRequestAt).toBe(agent.lastRequestAt())
      expect(new Date(body.lastRequestAt).getTime()).not.toBeNaN()
    })
  })
})
