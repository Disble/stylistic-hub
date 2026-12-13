import { describe, expect, it } from 'vitest'
import type { StepDescriptor } from '../pipeline-catalog'
import { optionDefault, optionSchema, optionValue, validateOptionWrite } from './pipeline-options'

/** A step with one option of each kind, because today's catalog has no toggles. */
const CATALOG: StepDescriptor[] = [
  {
    id: 'checks',
    group: 'analysis',
    order: 1,
    fixed: false,
    usesModel: true,
    title: 'Checks',
    summary: 's',
    description: 'd',
    options: [
      {
        id: 'groups',
        kind: 'toggles',
        label: 'Groups',
        groups: [
          { id: 'spelling', label: 'Spelling', description: 'Misspelled words.', defaultOn: true },
          { id: 'habits', label: 'Habits', description: 'Repeated words.', defaultOn: false }
        ]
      },
      { id: 'model', kind: 'model', label: 'Model' },
      { id: 'note', kind: 'text', label: 'Note', maxLength: 5 }
    ]
  }
]

describe('validateOptionWrite', () => {
  it('parses a toggles value over the groups the option declares', () => {
    expect(validateOptionWrite('checks', 'groups', { spelling: false }, CATALOG)).toEqual({
      ok: true,
      value: { spelling: false }
    })
  })

  it('refuses a toggle for a group the option does not declare, or one that is not a boolean', () => {
    expect(validateOptionWrite('checks', 'groups', { clichés: true }, CATALOG)).toMatchObject({
      ok: false,
      error: 'invalid-value'
    })
    expect(validateOptionWrite('checks', 'groups', { spelling: 'no' }, CATALOG)).toMatchObject({
      ok: false,
      error: 'invalid-value'
    })
    expect(validateOptionWrite('checks', 'groups', ['spelling'], CATALOG)).toMatchObject({
      ok: false,
      error: 'invalid-value'
    })
  })

  it('accepts a model as provider/id, with slashes inside the id, or null to use the global model', () => {
    expect(validateOptionWrite('checks', 'model', 'openai/gpt-5', CATALOG)).toEqual({
      ok: true,
      value: 'openai/gpt-5'
    })
    expect(validateOptionWrite('checks', 'model', 'openrouter/meta/llama-4', CATALOG)).toMatchObject({
      ok: true
    })
    expect(validateOptionWrite('checks', 'model', null, CATALOG)).toEqual({ ok: true, value: null })
  })

  it('refuses a model that is not provider/id', () => {
    for (const value of ['gpt-5', '/gpt-5', 'openai/', 'open ai/gpt', '', 5]) {
      expect(validateOptionWrite('checks', 'model', value, CATALOG)).toMatchObject({
        ok: false,
        error: 'invalid-value'
      })
    }
  })

  it('accepts a text up to its limit and refuses a longer one', () => {
    expect(validateOptionWrite('checks', 'note', '12345', CATALOG)).toEqual({ ok: true, value: '12345' })
    expect(validateOptionWrite('checks', 'note', '123456', CATALOG)).toMatchObject({
      ok: false,
      error: 'invalid-value'
    })
  })

  it('tells an unknown step from an unknown option', () => {
    expect(validateOptionWrite('nope', 'model', null, CATALOG)).toEqual({
      ok: false,
      error: 'unknown-step',
      message: 'No step nope.'
    })
    expect(validateOptionWrite('checks', 'nope', null, CATALOG)).toEqual({
      ok: false,
      error: 'unknown-option',
      message: 'Step checks has no option nope.'
    })
  })

  it('says why a value is invalid', () => {
    const result = validateOptionWrite('checks', 'note', '123456', CATALOG)

    expect(result).toMatchObject({ ok: false, error: 'invalid-value' })
    expect(result.ok === false && result.message).toMatch(/note/i)
  })

  it('validates against the real catalog by default', () => {
    expect(validateOptionWrite('correction', 'model', 'anthropic/claude-opus-4-5')).toMatchObject({
      ok: true
    })
    expect(validateOptionWrite('instructions', 'instructions', 'x'.repeat(4001))).toMatchObject({
      ok: false,
      error: 'invalid-value'
    })
  })
})

describe('optionDefault', () => {
  it('is every group at its own default, the global model and an empty text', () => {
    const [toggles, model, text] = CATALOG[0]!.options
    expect(optionDefault(toggles!)).toEqual({ spelling: true, habits: false })
    expect(optionDefault(model!)).toBeNull()
    expect(optionDefault(text!)).toBe('')
  })
})

describe('optionValue', () => {
  const [toggles, , text] = CATALOG[0]!.options

  it('is the stored value, and the default for a toggle group the stored value lacks', () => {
    expect(optionValue(toggles!, { spelling: false })).toEqual({ spelling: false, habits: false })
    expect(optionValue(toggles!, { habits: true })).toEqual({ spelling: true, habits: true })
    expect(optionValue(text!, 'abc')).toBe('abc')
  })

  it('is the default when nothing is stored or the stored value no longer fits the option', () => {
    expect(optionValue(toggles!, undefined)).toEqual({ spelling: true, habits: false })
    expect(optionValue(toggles!, { removed: true })).toEqual({ spelling: true, habits: false })
    expect(optionValue(text!, 'far too long')).toBe('')
  })
})

describe('optionSchema', () => {
  it('is one schema per option, which parses its own default', () => {
    for (const option of CATALOG[0]!.options) {
      expect(optionSchema(option).safeParse(optionDefault(option)).success).toBe(true)
    }
  })
})
