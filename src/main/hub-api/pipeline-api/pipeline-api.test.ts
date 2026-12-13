import { afterEach, describe, expect, it } from 'vitest'
import type { PipelineStep, PipelineView } from '../../../shared/bridge'
import { createPipelineApi } from './pipeline-api'
import {
  startFixtureServer,
  type Answer,
  type FixtureServer,
  type SeenRequest
} from '../__tests__/hub-server'

/** Servers of the current test, all closed afterwards. */
let open: FixtureServer[] = []

afterEach(async () => {
  await Promise.all(open.map((server) => server.close()))
  open = []
})

/** A step that uses a model, as the server describes it. */
const STEP: PipelineStep = {
  id: 'correction',
  group: 'analysis',
  order: 40,
  fixed: false,
  usesModel: true,
  title: 'Style review',
  summary: 'The main step.',
  description: 'An AI reads each section.',
  modelHint: 'Give it your best model.',
  available: true,
  model: { chosen: 'openai/gpt-5.4', effective: 'openai/gpt-5.4', fallback: false },
  options: [{ id: 'model', kind: 'model', label: 'Model', value: 'openai/gpt-5.4' }]
}

/** The pipeline as the server answers it. */
const VIEW: PipelineView = { schemaVersion: 1, steps: [STEP], fastMode: false }

/** Starts a fixture server and the pipeline API pointed at it. */
async function setup(answer: (request: SeenRequest) => Answer) {
  const server = await startFixtureServer(answer)
  open.push(server)
  return { api: createPipelineApi(server.connection), seen: server.seen }
}

describe('pipeline api', () => {
  it('reads the pipeline with the hub token', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: VIEW }))

    await expect(api.get()).resolves.toEqual(VIEW)

    expect(seen.map((r) => [r.method, r.url])).toEqual([['GET', '/api/v1/pipeline']])
    expect(seen[0]?.authorization).toMatch(/^Bearer /)
  })

  it('reports an older server, which has no pipeline, as unavailable', async () => {
    const { api } = await setup(() => ({ status: 404, body: { status: 404, detail: 'Not found.' } }))

    await expect(api.get()).resolves.toBeUndefined()
  })

  it('keeps an option of a kind it does not know as unknown, so a newer server still shows', async () => {
    const step = { ...STEP, options: [{ id: 'tone', kind: 'slider', label: 'Tone', value: 3, min: 0 }] }
    const { api } = await setup(() => ({ status: 200, body: { ...VIEW, steps: [step] } }))

    const view = await api.get()

    expect(view?.steps[0]?.options).toEqual([{ id: 'tone', kind: 'unknown', label: 'Tone' }])
  })

  it('keeps a step of a group it does not know', async () => {
    const { api } = await setup(() => ({
      status: 200,
      body: { ...VIEW, steps: [{ ...STEP, group: 'export' }] }
    }))

    await expect(api.get()).resolves.toMatchObject({ steps: [{ group: 'export' }] })
  })

  it('keeps the icon of a step, a name it does not know included, and reads a step without one', async () => {
    const steps = [
      { ...STEP, id: 'a', icon: 'sparkle' },
      { ...STEP, id: 'b', icon: 'rocket' },
      { ...STEP, id: 'c' }
    ]
    const { api } = await setup(() => ({ status: 200, body: { ...VIEW, steps } }))

    const view = await api.get()

    expect(view?.steps.map((step) => step.icon)).toEqual(['sparkle', 'rocket', undefined])
  })

  it('reads the fast-mode switch and the placeholder of a text option', async () => {
    const options = [
      {
        id: 'fast-mode',
        kind: 'fastMode',
        label: 'Fast mode',
        description: 'Sooner.',
        value: true,
        supported: false
      },
      { id: 'note', kind: 'text', label: 'Note', maxLength: 5, placeholder: 'Example', value: '' }
    ]
    const { api } = await setup(() => ({ status: 200, body: { ...VIEW, steps: [{ ...STEP, options }] } }))

    const view = await api.get()

    expect(view?.steps[0]?.options).toEqual(options)
  })

  it('rejects an answer that is not a pipeline', async () => {
    const { api } = await setup(() => ({ status: 200, body: { steps: 'none' } }))

    await expect(api.get()).rejects.toThrow('The hub server answered something this hub does not understand.')
  })

  it('rejects any other failure with the API detail', async () => {
    const { api } = await setup(() => ({ status: 500, body: { status: 500, detail: 'It broke.' } }))

    await expect(api.get()).rejects.toThrow('It broke.')
  })

  it('saves one option with a JSON body and returns the step as saved', async () => {
    const saved = { ...STEP, model: { chosen: null, effective: 'openai/gpt-5.4', fallback: false } }
    const { api, seen } = await setup(() => ({ status: 200, body: saved }))

    await expect(api.setOption('correction', 'model', null)).resolves.toEqual(saved)

    expect(seen[0]).toMatchObject({
      method: 'PUT',
      url: '/api/v1/pipeline/steps/correction/options/model',
      contentType: 'application/json'
    })
    expect(JSON.parse(seen[0]?.body ?? '')).toEqual({ value: null })
  })

  it('escapes the step and option it names in the path', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: STEP }))

    await api.setOption('a/b', 'c d', 'x')

    expect(seen[0]?.url).toBe('/api/v1/pipeline/steps/a%2Fb/options/c%20d')
  })

  it('rejects a refused value with the API detail', async () => {
    const { api } = await setup(() => ({
      status: 422,
      body: { status: 422, detail: 'The model must be provider/id.' }
    }))

    await expect(api.setOption('correction', 'model', 'gpt')).rejects.toThrow(
      'The model must be provider/id.'
    )
  })

  it('forgets every step model and returns the pipeline', async () => {
    const { api, seen } = await setup(() => ({ status: 200, body: VIEW }))

    await expect(api.clearModels()).resolves.toEqual(VIEW)

    expect(seen.map((r) => [r.method, r.url])).toEqual([['DELETE', '/api/v1/pipeline/models']])
  })

  it('reports an older server, which keeps no step models, as having nothing to forget', async () => {
    const { api } = await setup(() => ({ status: 404, body: { status: 404, detail: 'Not found.' } }))

    await expect(api.clearModels()).resolves.toBeUndefined()
  })
})
