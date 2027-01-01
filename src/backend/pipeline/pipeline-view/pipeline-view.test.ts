import { describe, expect, it } from 'vitest'
import type { StepDescriptor } from '../pipeline-catalog'
import { buildPipelineView } from './pipeline-view'
import type { PipelineViewInput } from './pipeline-view.types'

/** What the resolver says when no step has a model of its own and Pi has a default. */
const DEFAULT_MODEL = { chosen: null, effective: 'openai/gpt-5' }

/** A view input over the real catalog; each test changes what it is about. */
function input(overrides: Partial<PipelineViewInput> = {}): PipelineViewInput {
  return {
    values: {},
    instructions: null,
    fastMode: false,
    fastSupported: true,
    resolveModel: () => DEFAULT_MODEL,
    ...overrides
  }
}

describe('buildPipelineView', () => {
  it('carries the schema version, fast mode and every step in canvas order', () => {
    const view = buildPipelineView(input({ fastMode: true }))

    expect(view.schemaVersion).toBe(1)
    expect(view.fastMode).toBe(true)
    expect(view.steps.map((step) => step.id)).toEqual([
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
  })

  it('describes a step with its copy, group and flags', () => {
    const step = buildPipelineView(input()).steps.find((s) => s.id === 'correction')

    expect(step).toMatchObject({
      id: 'correction',
      group: 'analysis',
      fixed: false,
      usesModel: true,
      title: 'Style review',
      icon: 'sparkle',
      summary: 'Reads with your style profile and suggests changes.',
      modelHint: 'The step that matters most. Give it your best model.',
      available: true
    })
    expect(step).not.toHaveProperty('unavailableReason')
  })

  it('gives a step that uses no model neither a model nor a hint', () => {
    const step = buildPipelineView(input()).steps.find((s) => s.id === 'manuscript')

    expect(step).toMatchObject({ usesModel: false, available: true, options: [] })
    expect(step).not.toHaveProperty('model')
    expect(step).not.toHaveProperty('modelHint')
  })

  it('reports the model a step uses: its own choice, or the global one when it has none', () => {
    const view = buildPipelineView(
      input({
        values: { correction: { model: 'anthropic/claude-opus-4-5' } },
        resolveModel: (id) =>
          id === 'correction'
            ? { chosen: 'anthropic/claude-opus-4-5', effective: 'anthropic/claude-opus-4-5' }
            : DEFAULT_MODEL
      })
    )
    const byId = Object.fromEntries(view.steps.map((s) => [s.id, s]))

    expect(byId.correction?.model).toEqual({
      chosen: 'anthropic/claude-opus-4-5',
      effective: 'anthropic/claude-opus-4-5',
      fallback: false
    })
    expect(byId.correction?.options).toContainEqual(
      expect.objectContaining({ id: 'model', kind: 'model', value: 'anthropic/claude-opus-4-5' })
    )
    expect(byId.feedback?.model).toEqual({ chosen: null, effective: 'openai/gpt-5', fallback: false })
  })

  it('reports a fallback when the chosen model is no longer offered', () => {
    const view = buildPipelineView(
      input({
        values: { feedback: { model: 'groq/gone' } },
        resolveModel: () => ({ chosen: 'groq/gone', effective: 'openai/gpt-5' })
      })
    )

    expect(view.steps.find((s) => s.id === 'feedback')?.model).toEqual({
      chosen: 'groq/gone',
      effective: 'openai/gpt-5',
      fallback: true
    })
  })

  it('marks every step that uses a model as needing sign-in when there is no model at all', () => {
    const view = buildPipelineView(input({ resolveModel: () => ({ chosen: null, effective: null }) }))

    for (const step of view.steps) {
      if (step.usesModel) {
        expect(step).toMatchObject({
          available: false,
          unavailableReason: 'Sign in to an AI provider to use this step.'
        })
        expect(step.model).toEqual({ chosen: null, effective: null, fallback: false })
      } else {
        expect(step.available).toBe(true)
      }
    }
  })

  it('shows the correction instructions as the text option of the instructions step', () => {
    const option = (instructions: string | null) =>
      buildPipelineView(input({ instructions }))
        .steps.find((s) => s.id === 'instructions')
        ?.options.find((o) => o.id === 'instructions')

    expect(option('Use « ».\nNo adverbs.')).toMatchObject({
      kind: 'text',
      label: 'Instructions for every analysis',
      placeholder: 'Example: Keep my dialogue punctuation as it is.',
      maxLength: 4000,
      value: 'Use « ».\nNo adverbs.'
    })
    expect(option(null)).toMatchObject({ value: '' })
  })

  it('shows fast mode as the switch of the correction step, disabled when the model has no faster tier', () => {
    const option = (input_: Partial<PipelineViewInput>) =>
      buildPipelineView(input(input_))
        .steps.find((s) => s.id === 'correction')
        ?.options.find((o) => o.id === 'fast-mode')

    expect(option({ fastMode: true })).toMatchObject({ kind: 'fastMode', value: true, supported: true })
    expect(option({ fastSupported: false })).toMatchObject({ value: false, supported: false })
  })

  describe('over a step with every option kind', () => {
    const GROUPS = [
      { id: 'spelling', label: 'Spelling', description: 'Misspelled words.', defaultOn: true },
      { id: 'habits', label: 'Habits', description: 'Repeated words.', defaultOn: false }
    ]
    const catalog: StepDescriptor[] = [
      {
        id: 'checks',
        group: 'analysis',
        order: 2,
        fixed: false,
        usesModel: false,
        title: 'Checks',
        summary: 's',
        description: 'd',
        options: [
          { id: 'groups', kind: 'toggles', label: 'Groups', groups: GROUPS },
          { id: 'note', kind: 'text', label: 'Note', maxLength: 5 }
        ]
      },
      {
        id: 'first',
        group: 'input',
        order: 1,
        fixed: true,
        usesModel: false,
        title: 'First',
        summary: 's',
        description: 'd',
        options: []
      }
    ]

    it('sorts by order and reads each stored value, or its default', () => {
      const view = buildPipelineView(input({ values: { checks: { groups: { spelling: false } } } }), catalog)

      expect(view.steps.map((s) => s.id)).toEqual(['first', 'checks'])
      expect(view.steps[1]?.options).toEqual([
        {
          id: 'groups',
          kind: 'toggles',
          label: 'Groups',
          groups: GROUPS,
          value: { spelling: false, habits: false }
        },
        { id: 'note', kind: 'text', label: 'Note', maxLength: 5, value: '' }
      ])
    })

    it('fills a toggle group nobody stored with its default', () => {
      const view = buildPipelineView(input({ values: { checks: { groups: { habits: true } } } }), catalog)

      expect(view.steps[1]?.options[0]).toMatchObject({ value: { spelling: true, habits: true } })
    })

    it('falls back to the default when a stored value no longer fits its option', () => {
      const view = buildPipelineView(
        input({ values: { checks: { groups: { removed: true }, note: 'far too long' } } }),
        catalog
      )

      expect(view.steps[1]?.options.map((o) => o.value)).toEqual([{ spelling: true, habits: false }, ''])
    })
  })
})
