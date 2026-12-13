import { describe, expect, it } from 'vitest'
import { stepById } from './pipeline-catalog'
import { PIPELINE_STEP, PIPELINE_STEPS } from './pipeline-catalog.constants'

/** The copy each step shows on the canvas and in its panel, as the plan words it. */
const COPY = {
  manuscript: {
    title: 'Your manuscript',
    summary: 'The text you send from Word.',
    description:
      'When you press Analyze in Word, the add-in sends the text here. Long chapters are read in sections of about 12,000 characters, so nothing gets skipped and sections can be reviewed at the same time.'
  },
  instructions: {
    title: 'Your instructions',
    summary: 'What you always want, in your own words.',
    description:
      'A first AI pass that applies what you always want, in your own words, one per line. With no instructions, this step has nothing to do.',
    modelHint: 'A short task: a smaller model usually does it well.'
  },
  correction: {
    title: 'Style review',
    summary: 'The main step: suggestions that keep your voice.',
    description:
      "The main step. An AI reads each section with this document's style profile and suggests corrections that keep your voice. Most of your subscription is used here.",
    modelHint: 'The step that matters most. Give it your best model.'
  },
  suggestions: {
    title: 'Suggestions in Word',
    summary: 'Track changes with a comment that explains why.',
    description:
      'Each suggestion arrives as a track change with a comment that explains why. Only changes Word can place cleanly reach you; overlapping ones are merged or left out.'
  },
  'profile-update': {
    title: 'Learn your style',
    summary: "After each analysis, updates this document's style profile.",
    description:
      "After you get your suggestions, an AI updates this document's style profile, so the next review knows your manuscript better.",
    modelHint: 'Runs once per analysis, in the background. A smaller model saves your main subscription.'
  },
  feedback: {
    title: 'Learn from your replies',
    summary: 'When you accept or reject a suggestion with a comment.',
    description:
      'When you accept or reject a suggestion and leave a comment, an AI reads it and decides whether the style profile should change. Without a comment, nothing is sent.',
    modelHint: 'Short and occasional. A small, cheap model is enough.'
  },
  'profile-chat': {
    title: 'Edit profiles with Pi',
    summary: 'When you ask Pi to change a profile on Profiles.',
    description:
      'On the Profiles screen you can ask Pi to change a style profile in your own words. It is not part of an analysis and runs only when you ask, so it has its own model.',
    modelHint: 'Simple edits work well with a small or local model.'
  }
} as const

describe('PIPELINE_STEPS', () => {
  it('lists every step of today in the order the canvas draws them', () => {
    const ordered = [...PIPELINE_STEPS].sort((a, b) => a.order - b.order).map((step) => step.id)

    expect(ordered).toEqual([
      'manuscript',
      'instructions',
      'correction',
      'suggestions',
      'feedback',
      'profile-update',
      'profile-chat'
    ])
    expect(new Set(PIPELINE_STEPS.map((step) => step.order)).size).toBe(PIPELINE_STEPS.length)
  })

  it('has no Quick checks step until the static checks land', () => {
    expect(PIPELINE_STEPS.map((step) => step.id)).not.toContain('quick-checks')
  })

  it('places each step in its group', () => {
    expect(Object.fromEntries(PIPELINE_STEPS.map((step) => [step.id, step.group]))).toEqual({
      manuscript: 'input',
      instructions: 'analysis',
      correction: 'analysis',
      suggestions: 'output',
      feedback: 'learning',
      'profile-update': 'learning',
      'profile-chat': 'on-request'
    })
  })

  it('marks only the manuscript and the suggestions as fixed', () => {
    expect(PIPELINE_STEPS.filter((step) => step.fixed).map((step) => step.id)).toEqual([
      'manuscript',
      'suggestions'
    ])
  })

  it('says in plain words what each step is, with the model hint only on the steps that use a model', () => {
    for (const step of PIPELINE_STEPS) {
      const copy: { title: string; summary: string; description: string; modelHint?: string } =
        COPY[step.id as keyof typeof COPY]
      expect(step).toMatchObject({
        title: copy.title,
        summary: copy.summary,
        description: copy.description
      })
      expect(step.modelHint).toBe(copy.modelHint)
    }
  })

  it('declares a model option on every step that uses a model, once, and on no other', () => {
    for (const step of PIPELINE_STEPS) {
      const models = step.options.filter((option) => option.kind === 'model')
      expect(models.map((option) => option.id)).toEqual(step.usesModel ? ['model'] : [])
    }
    expect(PIPELINE_STEPS.filter((step) => step.usesModel).map((step) => step.id)).toEqual([
      'instructions',
      'correction',
      'feedback',
      'profile-update',
      'profile-chat'
    ])
  })

  it('lets writers change only these options, never the steps themselves', () => {
    // Writers may not turn a step off, move, add or remove one (L2): a new option here is a deliberate change.
    expect(
      Object.fromEntries(PIPELINE_STEPS.map((step) => [step.id, step.options.map((option) => option.id)]))
    ).toEqual({
      manuscript: [],
      instructions: ['instructions', 'model'],
      correction: ['model'],
      suggestions: [],
      feedback: ['model'],
      'profile-update': ['model'],
      'profile-chat': ['model']
    })
  })

  it('gives the instructions step one text option capped like the stored preference', () => {
    expect(stepById('instructions')?.options).toContainEqual({
      id: 'instructions',
      kind: 'text',
      label: 'Instructions, one per line',
      maxLength: 4000
    })
  })
})

describe('PIPELINE_STEP', () => {
  it('names each catalog entry, so call sites never spell a step id', () => {
    expect(Object.values(PIPELINE_STEP).sort()).toEqual(PIPELINE_STEPS.map((step) => step.id).sort())
  })
})

describe('stepById', () => {
  it('finds a step, or nothing for an id the catalog does not know', () => {
    expect(stepById('correction')?.title).toBe('Style review')
    expect(stepById('quick-checks')).toBeUndefined()
  })

  it('reads another catalog when given one', () => {
    expect(stepById('x', [{ ...PIPELINE_STEPS[0]!, id: 'x' }])?.id).toBe('x')
  })
})
