import { describe, expect, it, vi } from 'vitest'
import { Problem } from '../../analysis/errors'
import type { StepDescriptor } from '../pipeline-catalog'
import { createPipelineService } from './pipeline-service'
import type { PipelineServiceDeps } from './pipeline-service.types'

/** An in-memory stand-in for the settings table, as the SQLite repository behaves. */
function settingsFake(
  initial: Record<string, Record<string, unknown>> = {}
): PipelineServiceDeps['settings'] {
  const data = structuredClone(initial)
  return {
    all: () => structuredClone(data),
    set: (step, option, value) => {
      ;(data[step] ??= {})[option] = value
    },
    delete: (step, option) => {
      delete data[step]?.[option]
    },
    deleteModels: () => {
      for (const options of Object.values(data)) delete options['model']
    }
  }
}

/** An in-memory stand-in for the preferences row. */
function preferencesFake(instructions: string | null = null, fastMode = false) {
  let stored = instructions
  return {
    getCorrectionInstructions: () => stored,
    setCorrectionInstructions: vi.fn((value: string | null) => (stored = value?.trim() || null)),
    getFastMode: () => fastMode,
    setFastMode: vi.fn((enabled: boolean) => (fastMode = enabled))
  }
}

/** The service over fakes; Pi offers `offered` models and the rest fall back to `openai/gpt-5`. */
function setup(
  options: {
    settings?: Record<string, Record<string, unknown>>
    instructions?: string | null
    fastMode?: boolean
    fastSupported?: boolean
    offered?: string[]
    fallback?: string | null
    catalog?: StepDescriptor[]
  } = {}
) {
  const { offered = [], fallback = 'openai/gpt-5' } = options
  const settings = settingsFake(options.settings)
  const preferences = preferencesFake(options.instructions ?? null, options.fastMode ?? false)
  const service = createPipelineService(
    {
      settings,
      preferences,
      effectiveModel: async (chosen) => (chosen && offered.includes(chosen) ? chosen : fallback),
      fastSupported: async () => options.fastSupported ?? true
    },
    options.catalog
  )
  return { service, settings, preferences }
}

describe('createPipelineService', () => {
  describe('view', () => {
    it('reads the instructions and fast mode from the preferences and the rest from the settings', async () => {
      const { service } = setup({
        instructions: 'No adverbs.',
        fastMode: true,
        settings: { correction: { model: 'anthropic/claude-opus-4-5' } },
        offered: ['anthropic/claude-opus-4-5']
      })

      const view = await service.view()
      const byId = Object.fromEntries(view.steps.map((step) => [step.id, step]))

      expect(view.fastMode).toBe(true)
      expect(byId['instructions']?.options).toContainEqual(
        expect.objectContaining({ id: 'instructions', value: 'No adverbs.' })
      )
      expect(byId['correction']?.model).toEqual({
        chosen: 'anthropic/claude-opus-4-5',
        effective: 'anthropic/claude-opus-4-5',
        fallback: false
      })
      expect(byId['feedback']?.model).toEqual({ chosen: null, effective: 'openai/gpt-5', fallback: false })
    })

    it('reports a fallback for a choice Pi no longer offers, and needs sign-in when no model exists', async () => {
      const gone = setup({ settings: { feedback: { model: 'groq/gone' } } })
      const none = setup({ fallback: null })

      const [feedback] = (await gone.service.view()).steps.filter((step) => step.id === 'feedback')
      const steps = (await none.service.view()).steps.filter((step) => step.usesModel)

      expect(feedback?.model).toEqual({ chosen: 'groq/gone', effective: 'openai/gpt-5', fallback: true })
      expect(steps.every((step) => !step.available)).toBe(true)
    })

    it('ignores a stored model that is not provider/id, as if none were chosen', async () => {
      const { service } = setup({ settings: { feedback: { model: 'garbage' } } })

      const feedback = (await service.view()).steps.find((step) => step.id === 'feedback')

      expect(feedback?.model?.chosen).toBeNull()
    })
  })

  describe('fast mode', () => {
    it('reads the stored preference and whether the chosen model has a faster tier', async () => {
      const { service } = setup({ fastMode: true, fastSupported: false })

      const option = (await service.view()).steps
        .find((step) => step.id === 'correction')
        ?.options.find((o) => o.id === 'fast-mode')

      expect(option).toMatchObject({ value: true, supported: false })
    })

    it('offers the switch when nothing says whether the model has a faster tier', async () => {
      const service = createPipelineService({
        settings: settingsFake(),
        preferences: preferencesFake(),
        effectiveModel: async () => 'openai/gpt-5'
      })

      const option = (await service.view()).steps
        .find((step) => step.id === 'correction')
        ?.options.find((o) => o.id === 'fast-mode')

      expect(option).toMatchObject({ supported: true })
    })

    it('saves the switch into the same preference the preferences route writes, and answers the step', async () => {
      const { service, preferences, settings } = setup()

      const step = await service.setOption('correction', 'fast-mode', true)

      expect(preferences.setFastMode).toHaveBeenCalledWith(true)
      expect(settings.all()).toEqual({})
      expect(step.options.find((o) => o.id === 'fast-mode')).toMatchObject({ value: true })
    })

    it('refuses a value that is not a boolean, and stores nothing', async () => {
      const { service, preferences } = setup()

      await expect(service.setOption('correction', 'fast-mode', 'yes')).rejects.toMatchObject({
        code: 'invalid_value'
      })
      expect(preferences.setFastMode).not.toHaveBeenCalled()
    })
  })

  describe('chosenModel', () => {
    it('is the model saved for a step, or nothing', () => {
      const { service } = setup({ settings: { correction: { model: 'a/b' }, feedback: { model: 5 } } })

      expect(service.chosenModel('correction')).toBe('a/b')
      expect(service.chosenModel('feedback')).toBeNull()
      expect(service.chosenModel('profile-update')).toBeNull()
    })
  })

  describe('toggles', () => {
    it('is the saved switches over the defaults of the catalog, read when asked', async () => {
      const { service, settings } = setup()

      expect(service.toggles('static-check', 'groups')).toEqual({
        spelling: true,
        overusedPhrases: false,
        styleHabits: true
      })
      await service.setOption('static-check', 'groups', { spelling: false })
      expect(service.toggles('static-check', 'groups')).toEqual({
        spelling: false,
        overusedPhrases: false,
        styleHabits: true
      })
      settings.set('static-check', 'groups', { styleHabits: false })
      expect(service.toggles('static-check', 'groups')).toEqual({
        spelling: true,
        overusedPhrases: false,
        styleHabits: false
      })
    })

    it('is nothing for a step or option that is not a toggles option', () => {
      const { service } = setup()

      expect(service.toggles('no-step', 'groups')).toEqual({})
      expect(service.toggles('static-check', 'no-option')).toEqual({})
      expect(service.toggles('correction', 'fast-mode')).toEqual({})
    })
  })

  describe('setOption', () => {
    it("saves a step's model and answers the updated step", async () => {
      const { service, settings } = setup({ offered: ['a/b'] })

      const step = await service.setOption('correction', 'model', 'a/b')

      expect(settings.all()).toEqual({ correction: { model: 'a/b' } })
      expect(step).toMatchObject({ id: 'correction', model: { chosen: 'a/b', effective: 'a/b' } })
    })

    it('saves a model for the editorial inquiry step alone', async () => {
      const { service } = setup({ offered: ['a/b'] })

      await service.setOption('editorial-inquiry', 'model', 'a/b')

      expect(service.chosenModel('editorial-inquiry')).toBe('a/b')
      expect(service.chosenModel('profile-chat')).toBeNull()
    })

    it('forgets the model with null, so the step follows the global one', async () => {
      const { service, settings } = setup({ settings: { correction: { model: 'a/b' } } })

      const step = await service.setOption('correction', 'model', null)

      expect(settings.all()).toEqual({ correction: {} })
      expect(step.model?.chosen).toBeNull()
    })

    it('writes the instructions to the preferences, where the add-in reads them, never to the settings', async () => {
      const { service, settings, preferences } = setup()

      const step = await service.setOption('instructions', 'instructions', '  Use « ».  ')

      expect(preferences.setCorrectionInstructions).toHaveBeenCalledWith('  Use « ».  ')
      expect(settings.all()).toEqual({})
      expect(step.options).toContainEqual(expect.objectContaining({ id: 'instructions', value: 'Use « ».' }))
    })

    it('saves any other option as is', async () => {
      const catalog: StepDescriptor[] = [
        {
          id: 'checks',
          group: 'analysis',
          order: 1,
          fixed: false,
          usesModel: false,
          title: 't',
          summary: 's',
          description: 'd',
          options: [
            {
              id: 'groups',
              kind: 'toggles',
              label: 'G',
              groups: [{ id: 'spelling', label: 'S', description: 'd', defaultOn: true }]
            }
          ]
        }
      ]
      const { service, settings } = setup({ catalog })

      const step = await service.setOption('checks', 'groups', { spelling: false })

      expect(settings.all()).toEqual({ checks: { groups: { spelling: false } } })
      expect(step.options[0]?.value).toEqual({ spelling: false })
    })

    it('refuses an unknown step or option as not found, and a bad value as invalid, writing nothing', async () => {
      const { service, settings, preferences } = setup()

      await expect(service.setOption('nope', 'model', null)).rejects.toMatchObject({
        name: 'Problem',
        code: 'not_found'
      })
      await expect(service.setOption('correction', 'nope', null)).rejects.toMatchObject({ code: 'not_found' })
      await expect(service.setOption('correction', 'model', 'no-slash')).rejects.toBeInstanceOf(Problem)
      await expect(service.setOption('correction', 'model', 'no-slash')).rejects.toMatchObject({
        code: 'invalid_value'
      })
      await expect(service.setOption('instructions', 'instructions', 'x'.repeat(4001))).rejects.toMatchObject(
        {
          code: 'invalid_value'
        }
      )
      expect(settings.all()).toEqual({})
      expect(preferences.setCorrectionInstructions).not.toHaveBeenCalled()
    })
  })

  describe('clearModels', () => {
    it('forgets every step model and answers the view', async () => {
      const { service, settings } = setup({
        settings: { correction: { model: 'a/b' }, feedback: { model: 'c/d' } }
      })

      const view = await service.clearModels()

      expect(settings.all()).toEqual({ correction: {}, feedback: {} })
      expect(view.steps.filter((step) => step.model).every((step) => step.model?.chosen === null)).toBe(true)
    })
  })
})
