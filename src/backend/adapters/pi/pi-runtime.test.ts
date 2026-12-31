import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createChosenModel } from './pi-runtime'

/** Fresh Pi directory for each test. */
let agentDir: string

beforeEach(() => {
  agentDir = mkdtempSync(join(tmpdir(), 'hub-pi-backend-'))
})

afterEach(() => {
  rmSync(agentDir, { recursive: true, force: true })
})

/** Writes what the Provider screen leaves behind: a credential and the chosen model. */
function choose(provider: string, modelId: string, signedIn = true): void {
  if (signedIn) {
    writeFileSync(
      join(agentDir, 'auth.json'),
      JSON.stringify({ [provider]: { type: 'api_key', key: 'sk-test' } })
    )
  }
  writeFileSync(
    join(agentDir, 'settings.json'),
    JSON.stringify({ defaultProvider: provider, defaultModel: modelId })
  )
}

describe('createChosenModel', () => {
  it('has no model before one is chosen', async () => {
    const { getModel } = await createChosenModel(agentDir)

    expect(await getModel()).toBeUndefined()
  })

  it('returns the model chosen on the Provider screen, even after the backend started', async () => {
    const { getModel, runtime } = await createChosenModel(agentDir)
    const [first] = runtime.getModels('anthropic')
    if (!first) throw new Error('expected an Anthropic model')

    choose('anthropic', first.id)

    expect(await getModel()).toMatchObject({ provider: 'anthropic', id: first.id })
  })

  it('has no model when the chosen provider is signed out', async () => {
    const { getModel, runtime } = await createChosenModel(agentDir)
    const [first] = runtime.getModels('anthropic')
    if (!first) throw new Error('expected an Anthropic model')

    choose('anthropic', first.id, false)

    expect(await getModel()).toBeUndefined()
  })

  it('finds a local model the hub added to models.json after the backend started', async () => {
    const { getModel } = await createChosenModel(agentDir)
    writeFileSync(
      join(agentDir, 'models.json'),
      JSON.stringify({
        providers: {
          local: {
            baseUrl: 'http://localhost:11434/v1',
            api: 'openai-completions',
            apiKey: 'local',
            models: [{ id: 'qwen3:8b' }]
          }
        }
      })
    )
    choose('local', 'qwen3:8b', false)

    expect(await getModel()).toMatchObject({ provider: 'local', id: 'qwen3:8b' })
  })
})

describe('modelFor', () => {
  /** Two models of Anthropic, the second one signed in for with the first as the global model. */
  async function twoModels() {
    const pi = await createChosenModel(agentDir)
    const [first, second] = pi.runtime.getModels('anthropic')
    if (!first || !second) throw new Error('expected two Anthropic models')
    choose('anthropic', first.id)
    return { pi, first, second }
  }

  it('returns the model chosen for the step instead of the global one', async () => {
    const { pi, second } = await twoModels()

    expect(await pi.modelFor(`anthropic/${second.id}`)).toMatchObject({
      provider: 'anthropic',
      id: second.id
    })
  })

  it('returns the global model when the step has no choice', async () => {
    const { pi, first } = await twoModels()

    expect(await pi.modelFor(null)).toMatchObject({ id: first.id })
  })

  it('returns the global model when Pi no longer offers the choice: signed out, retired or malformed', async () => {
    const { pi, first } = await twoModels()

    for (const chosen of ['openai/gpt-5', 'anthropic/retired-model', 'no-slash', '/x', 'x/']) {
      expect(await pi.modelFor(chosen)).toMatchObject({ id: first.id })
    }
  })

  it('returns the global model once the provider of the step signs out while the backend runs', async () => {
    const { pi, first } = await twoModels()
    const [openai] = pi.runtime.getModels('openai')
    if (!openai) throw new Error('expected an OpenAI model')
    const signIn = (providers: string[]) =>
      writeFileSync(
        join(agentDir, 'auth.json'),
        JSON.stringify(Object.fromEntries(providers.map((p) => [p, { type: 'api_key', key: 'sk-test' }])))
      )
    signIn(['anthropic', 'openai'])
    expect(await pi.modelFor(`openai/${openai.id}`)).toMatchObject({ provider: 'openai', id: openai.id })

    signIn(['anthropic'])

    expect(await pi.modelFor(`openai/${openai.id}`)).toMatchObject({ provider: 'anthropic', id: first.id })
  })

  it('returns nothing when there is no global model and the choice is not offered', async () => {
    const pi = await createChosenModel(agentDir)

    expect(await pi.modelFor('anthropic/claude')).toBeUndefined()
    expect(await pi.modelFor(null)).toBeUndefined()
  })

  it('finds a local model the hub added to models.json after the backend started, with a slash in its id', async () => {
    const pi = await createChosenModel(agentDir)
    writeFileSync(
      join(agentDir, 'models.json'),
      JSON.stringify({
        providers: {
          local: {
            baseUrl: 'http://localhost:11434/v1',
            api: 'openai-completions',
            apiKey: 'local',
            models: [{ id: 'library/qwen3:8b' }]
          }
        }
      })
    )

    expect(await pi.modelFor('local/library/qwen3:8b')).toMatchObject({
      provider: 'local',
      id: 'library/qwen3:8b'
    })
  })

  it('does not reread the model list when the chosen or step model is already known', async () => {
    const pi = await createChosenModel(agentDir)
    const [first, second] = pi.runtime.getModels('anthropic')
    if (!first || !second) throw new Error('expected two Anthropic models')
    choose('anthropic', first.id)
    const refresh = vi.spyOn(pi.runtime, 'refresh')

    expect(await pi.getModel()).toMatchObject({ provider: 'anthropic', id: first.id })
    expect(await pi.modelFor(`anthropic/${second.id}`)).toMatchObject({
      provider: 'anthropic',
      id: second.id
    })
    expect(await pi.modelFor(null)).toMatchObject({ provider: 'anthropic', id: first.id })
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('available models', () => {
  it('lists the usable models of signed-in providers as provider/id and name, without credentials', async () => {
    const pi = await createChosenModel(agentDir)
    const [first] = pi.runtime.getModels('anthropic')
    if (!first) throw new Error('expected an Anthropic model')
    choose('anthropic', first.id)

    const models = await pi.listModels()

    expect(models).toContainEqual({ id: `anthropic/${first.id}`, name: first.name, provider: 'Anthropic' })
    expect(models.every((model) => Object.keys(model).sort().join(',') === 'id,name,provider')).toBe(true)
    expect(JSON.stringify(models)).not.toContain('sk-test')
  })

  it('lists a model added to models.json after the runtime started', async () => {
    const pi = await createChosenModel(agentDir)
    const [first] = pi.runtime.getModels('anthropic')
    if (!first) throw new Error('expected an Anthropic model')
    choose('anthropic', first.id)
    expect((await pi.listModels()).map((model) => model.id)).not.toContain('local/qwen3:8b')

    writeFileSync(
      join(agentDir, 'models.json'),
      JSON.stringify({
        providers: {
          local: {
            baseUrl: 'http://localhost:11434/v1',
            api: 'openai-completions',
            apiKey: 'local',
            models: [{ id: 'qwen3:8b' }]
          }
        }
      })
    )

    expect(await pi.listModels()).toContainEqual(expect.objectContaining({ id: 'local/qwen3:8b' }))
    expect(await pi.modelById('local/qwen3:8b')).toMatchObject({ provider: 'local', id: 'qwen3:8b' })
  })

  it('finds one available model by its provider/id and nothing when it is unknown or malformed', async () => {
    const pi = await createChosenModel(agentDir)
    const [first] = pi.runtime.getModels('anthropic')
    if (!first) throw new Error('expected an Anthropic model')
    choose('anthropic', first.id)

    expect(await pi.modelById(`anthropic/${first.id}`)).toMatchObject({
      provider: 'anthropic',
      id: first.id
    })
    expect(await pi.modelById('anthropic/missing-model')).toBeUndefined()
    expect(await pi.modelById('no-slash')).toBeUndefined()
    expect(await pi.modelById('/x')).toBeUndefined()
    expect(await pi.modelById('x/')).toBeUndefined()
  })

  it('stops waiting for a stalled listing when the signal aborts, and lists models again later', async () => {
    const pi = await createChosenModel(agentDir)
    const [first] = pi.runtime.getModels('anthropic')
    if (!first) throw new Error('expected an Anthropic model')
    choose('anthropic', first.id)
    const controller = new AbortController()
    controller.abort()

    await expect(pi.listModels(controller.signal)).rejects.toThrow()
    expect(await pi.listModels()).toContainEqual({
      id: `anthropic/${first.id}`,
      name: first.name,
      provider: 'Anthropic'
    })
  })

  it('resolves a model against the current list, so one removed after it was listed is gone', async () => {
    const pi = await createChosenModel(agentDir)
    writeFileSync(
      join(agentDir, 'models.json'),
      JSON.stringify({
        providers: {
          local: {
            baseUrl: 'http://localhost:11434/v1',
            api: 'openai-completions',
            apiKey: 'local',
            models: [{ id: 'qwen3:8b' }]
          }
        }
      })
    )
    expect(await pi.listModels()).toContainEqual(expect.objectContaining({ id: 'local/qwen3:8b' }))

    writeFileSync(join(agentDir, 'models.json'), JSON.stringify({ providers: {} }))

    expect(await pi.modelById('local/qwen3:8b')).toBeUndefined()
  })
})
