import { describe, expect, it } from 'vitest'
import { useApiV1 } from './__tests__/harness'

/** One step of the pipeline as the API answers it, with the fields these tests read. */
interface StepBody {
  id: string
  icon?: string
  available: boolean
  model?: { chosen: string | null; effective: string | null; fallback: boolean }
  options: { id: string; kind: string; value: unknown }[]
}

/** The pipeline as the API answers it. */
interface PipelineBody {
  schemaVersion: number
  fastMode: boolean
  steps: StepBody[]
}

/** The step with this id. */
const stepOf = (body: PipelineBody, id: string) => body.steps.find((step) => step.id === id)

describe('API v1 pipeline', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  it('serves the catalog with the current values, the model each step runs with and fast mode', async () => {
    const { send } = await setup()
    await send('PUT', '/preferences', { correctionInstructions: 'Respeta el voseo' })
    await send('PUT', '/preferences/fast-mode', { enabled: true })

    const response = await send('GET', '/pipeline')
    const body = (await response.json()) as PipelineBody

    expect(response.status).toBe(200)
    expect(body.schemaVersion).toBe(1)
    expect(body.fastMode).toBe(true)
    expect(body.steps.map((step) => step.id)).toEqual([
      'manuscript',
      'static-check',
      'instructions',
      'correction',
      'suggestions',
      'feedback',
      'profile-update',
      'profile-chat',
      'editorial-inquiry'
    ])
    expect(stepOf(body, 'instructions')?.options).toContainEqual(
      expect.objectContaining({ id: 'instructions', kind: 'text', value: 'Respeta el voseo' })
    )
    expect(body.steps.map((step) => step.icon)).toEqual([
      'document',
      'checks',
      'instructions',
      'sparkle',
      'comment',
      'feedback',
      'person',
      'assist',
      'assist'
    ])
    expect(stepOf(body, 'static-check')?.options).toEqual([
      expect.objectContaining({
        id: 'groups',
        kind: 'toggles',
        groups: [
          expect.objectContaining({ id: 'spelling', defaultOn: true, description: expect.any(String) }),
          expect.objectContaining({
            id: 'overusedPhrases',
            defaultOn: false,
            description: expect.any(String)
          }),
          expect.objectContaining({ id: 'styleHabits', defaultOn: true, description: expect.any(String) })
        ],
        value: { spelling: true, overusedPhrases: false, styleHabits: true }
      })
    ])
    expect(stepOf(body, 'correction')).toMatchObject({
      available: true,
      model: { chosen: null, effective: 'opencode-go/deepseek-v4.1-flash', fallback: false }
    })
  })

  it('saves the fast-mode switch of the correction step where the preferences route reads it', async () => {
    const { send } = await setup({ fast: { supported: false, model: 'a/b' } })

    const response = await send('PUT', '/pipeline/steps/correction/options/fast-mode', { value: true })

    expect(response.status).toBe(200)
    expect(
      ((await response.json()) as StepBody).options.find((option) => option.id === 'fast-mode')
    ).toMatchObject({ kind: 'fastMode', value: true, supported: false })
    expect(await (await send('GET', '/preferences/fast-mode')).json()).toMatchObject({ enabled: true })
    expect((await send('PUT', '/pipeline/steps/correction/options/fast-mode', { value: 'x' })).status).toBe(
      422
    )
  })

  it('needs sign-in for the steps that use a model when no model is chosen', async () => {
    const { send } = await setup({ model: null })

    const body = (await (await send('GET', '/pipeline')).json()) as PipelineBody

    expect(stepOf(body, 'correction')).toMatchObject({
      available: false,
      unavailableReason: expect.any(String)
    })
    expect(stepOf(body, 'manuscript')?.available).toBe(true)
  })

  it('saves the model of a step and answers the updated step, and the view keeps it', async () => {
    const { send } = await setup({ offered: ['openai/gpt-5'] })

    const response = await send('PUT', '/pipeline/steps/feedback/options/model', { value: 'openai/gpt-5' })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: 'feedback',
      model: { chosen: 'openai/gpt-5', effective: 'openai/gpt-5', fallback: false }
    })
    const view = (await (await send('GET', '/pipeline')).json()) as PipelineBody
    expect(stepOf(view, 'feedback')?.model?.chosen).toBe('openai/gpt-5')
    expect(stepOf(view, 'correction')?.model?.chosen).toBeNull()
  })

  it('reports a fallback for a model Pi does not offer, and forgets a model with null', async () => {
    const { send } = await setup()

    const chosen = await send('PUT', '/pipeline/steps/feedback/options/model', { value: 'groq/gone' })
    expect(await chosen.json()).toMatchObject({ model: { chosen: 'groq/gone', fallback: true } })

    const cleared = await send('PUT', '/pipeline/steps/feedback/options/model', { value: null })
    expect(await cleared.json()).toMatchObject({ model: { chosen: null, fallback: false } })
  })

  it('writes the instructions where the add-in reads them, in the preferences', async () => {
    const { send } = await setup()

    const response = await send('PUT', '/pipeline/steps/instructions/options/instructions', {
      value: '  Prefiero comillas angulares.  '
    })

    expect(await response.json()).toMatchObject({
      options: expect.arrayContaining([
        expect.objectContaining({ id: 'instructions', value: 'Prefiero comillas angulares.' })
      ])
    })
    expect(await (await send('GET', '/preferences')).json()).toMatchObject({
      correctionInstructions: 'Prefiero comillas angulares.'
    })
  })

  it('answers 404 for an unknown step or option, as a not_found problem', async () => {
    const { send } = await setup()

    for (const path of ['/pipeline/steps/nope/options/model', '/pipeline/steps/feedback/options/nope']) {
      const response = await send('PUT', path, { value: null })
      expect(response.status).toBe(404)
      expect(response.headers.get('content-type')).toBe('application/problem+json')
      expect(await response.json()).toMatchObject({ code: 'not_found', status: 404 })
    }
  })

  it('answers 422 for a value its option refuses, and stores nothing', async () => {
    const { send } = await setup()

    const tooLong = await send('PUT', '/pipeline/steps/instructions/options/instructions', {
      value: 'x'.repeat(4001)
    })
    const notAModel = await send('PUT', '/pipeline/steps/feedback/options/model', { value: 'no-slash' })

    expect(tooLong.status).toBe(422)
    expect(await tooLong.json()).toMatchObject({ code: 'validation_failed', status: 422 })
    expect(notAModel.status).toBe(422)
    const view = (await (await send('GET', '/pipeline')).json()) as PipelineBody
    expect(stepOf(view, 'feedback')?.model?.chosen).toBeNull()
  })

  it('answers 400 for a body that does not carry a value or carries more', async () => {
    const { send } = await setup()

    expect((await send('PUT', '/pipeline/steps/feedback/options/model', {})).status).toBe(400)
    expect(
      (await send('PUT', '/pipeline/steps/feedback/options/model', { value: null, extra: 1 })).status
    ).toBe(400)
  })

  it('clears the model of every step and answers the view', async () => {
    const { send } = await setup({ offered: ['a/b', 'c/d'] })
    await send('PUT', '/pipeline/steps/correction/options/model', { value: 'a/b' })
    await send('PUT', '/pipeline/steps/feedback/options/model', { value: 'c/d' })

    const response = await send('DELETE', '/pipeline/models')
    const body = (await response.json()) as PipelineBody

    expect(response.status).toBe(200)
    expect(body.steps.filter((step) => step.model).map((step) => step.model?.chosen)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null
    ])
  })

  it('publishes the strict pipeline schema in the OpenAPI document', async () => {
    const { send } = await setup()

    const { components } = (await (await send('GET', '/openapi.json')).json()) as {
      components: {
        schemas: Record<
          string,
          {
            properties: Record<string, { type?: string; enum?: unknown[] }>
            oneOf?: { properties: { kind: { enum: string[] } } }[]
          }
        >
      }
    }
    const pipeline = components.schemas['Pipeline']
    const step = components.schemas['PipelineStep']
    const option = components.schemas['PipelineOption']

    expect(pipeline?.properties['schemaVersion']).toEqual({ type: 'number', enum: [1] })
    expect(step?.properties['group']).toEqual({
      type: 'string',
      enum: ['input', 'analysis', 'output', 'learning', 'on-request']
    })
    expect(step?.properties['icon']?.enum).toEqual([
      'document',
      'checks',
      'instructions',
      'sparkle',
      'comment',
      'feedback',
      'person',
      'assist'
    ])
    expect(option?.oneOf?.map((variant) => variant.properties.kind.enum[0])).toEqual([
      'toggles',
      'model',
      'text',
      'fastMode'
    ])
  })

  it('leaves the preferences routes as they were', async () => {
    const { send } = await setup()
    await send('PUT', '/pipeline/steps/correction/options/model', { value: 'a/b' })

    expect(await (await send('PUT', '/preferences', { correctionInstructions: 'x' })).json()).toEqual({
      correctionInstructions: 'x',
      correctionInstructionsMaxLength: 4000
    })
    expect(await (await send('GET', '/preferences/fast-mode')).json()).toEqual({
      enabled: false,
      supported: false,
      model: 'opencode-go/deepseek-v4.1-flash'
    })
  })
})
