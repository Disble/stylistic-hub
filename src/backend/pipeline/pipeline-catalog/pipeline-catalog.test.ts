import { describe, expect, it } from 'vitest'
import { stepById } from './pipeline-catalog'
import { PIPELINE_STEP, PIPELINE_STEPS } from './pipeline-catalog.constants'

/** The copy each step shows on the canvas and in its panel, as the plan words it. */
const COPY = {
  'static-check': {
    title: 'Quick checks',
    summary: 'Spelling and common slips, without AI.',
    description:
      "Fast checks that run on your computer, without AI. Turn off the ones you don't want to hear about."
  },
  manuscript: {
    title: 'Your manuscript',
    summary: 'Arrives from Word and is read in sections.',
    description:
      'When you press Analyze in Word, the add-in sends the text here. Long chapters are read in sections of about 12,000 characters, so nothing gets skipped and sections can be reviewed at the same time.'
  },
  instructions: {
    title: 'Your instructions',
    summary: 'A first pass that follows what you asked for.',
    description:
      'A first AI pass that applies what you always want, in your own words, one per line. With no instructions, this step has nothing to do.',
    modelHint: 'A short task: a smaller model usually does it well.'
  },
  correction: {
    title: 'Style review',
    summary: 'Reads with your style profile and suggests changes.',
    description:
      "The main step. An AI reads each section with this document's style profile and suggests corrections that keep your voice. Most of your subscription is used here.",
    modelHint: 'The step that matters most. Give it your best model.'
  },
  suggestions: {
    title: 'Suggestions in Word',
    summary: 'Track changes and comments you accept or reject.',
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
  },
  'editorial-inquiry': {
    title: 'Ask about a suggestion',
    summary: 'When you ask a question about a suggestion.',
    description:
      'You can ask about a suggestion and compare alternatives before you decide. An AI answers from the suggestion and the text around it, without external sources, and never changes the suggestion.',
    modelHint: 'Runs only when you ask. A stronger model gives better-reasoned answers.'
  }
} as const

describe('PIPELINE_STEPS', () => {
  it('lists every step of today in the order the canvas draws them', () => {
    const ordered = [...PIPELINE_STEPS].sort((a, b) => a.order - b.order).map((step) => step.id)

    expect(ordered).toEqual([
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
    expect(new Set(PIPELINE_STEPS.map((step) => step.order)).size).toBe(PIPELINE_STEPS.length)
  })

  it('places each step in its group', () => {
    expect(Object.fromEntries(PIPELINE_STEPS.map((step) => [step.id, step.group]))).toEqual({
      manuscript: 'input',
      'static-check': 'analysis',
      instructions: 'analysis',
      correction: 'analysis',
      suggestions: 'output',
      feedback: 'learning',
      'profile-update': 'learning',
      'profile-chat': 'on-request',
      'editorial-inquiry': 'on-request'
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

  it('gives every step the icon its card shows, named after what it is and never after its id', () => {
    expect(Object.fromEntries(PIPELINE_STEPS.map((step) => [step.id, step.icon]))).toEqual({
      manuscript: 'document',
      'static-check': 'checks',
      instructions: 'instructions',
      correction: 'sparkle',
      suggestions: 'comment',
      feedback: 'feedback',
      'profile-update': 'person',
      'profile-chat': 'assist',
      'editorial-inquiry': 'assist'
    })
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
      'profile-chat',
      'editorial-inquiry'
    ])
  })

  it('lets writers change only these options, never the steps themselves', () => {
    // Writers may not turn a step off, move, add or remove one (L2): a new option here is a deliberate change.
    expect(
      Object.fromEntries(PIPELINE_STEPS.map((step) => [step.id, step.options.map((option) => option.id)]))
    ).toEqual({
      manuscript: [],
      'static-check': ['groups'],
      instructions: ['instructions', 'model'],
      correction: ['model', 'fast-mode'],
      suggestions: [],
      feedback: ['model'],
      'profile-update': ['model'],
      'profile-chat': ['model'],
      'editorial-inquiry': ['model']
    })
  })

  it('gives the correction step the fast-mode switch, worded as the mockup words it', () => {
    expect(stepById('correction')?.options).toContainEqual({
      id: 'fast-mode',
      kind: 'fastMode',
      label: 'Fast mode',
      description:
        'Answers sooner; may use more of your subscription. Applies to every step whose model supports it.'
    })
  })

  it('gives the instructions step one text option capped like the stored preference', () => {
    expect(stepById('instructions')?.options).toContainEqual({
      id: 'instructions',
      kind: 'text',
      label: 'Instructions for every analysis',
      placeholder: 'Example: Keep my dialogue punctuation as it is.',
      maxLength: 4000
    })
  })
})

describe('the Quick checks step', () => {
  it('is named after the analysis step it describes, and calls no model', () => {
    expect(PIPELINE_STEP.staticCheck).toBe('static-check')
    expect(stepById('static-check')).toMatchObject({ usesModel: false, fixed: false })
  })

  it('has one toggles option: spelling and style habits on, overused phrases off by default', () => {
    expect(stepById('static-check')?.options).toEqual([
      {
        id: 'groups',
        kind: 'toggles',
        label: 'Checks',
        groups: [
          {
            id: 'spelling',
            label: 'Spelling',
            description: 'Misspelled words. Example: haiga → haya.',
            defaultOn: true
          },
          {
            id: 'overusedPhrases',
            label: 'Overused phrases',
            description: 'Worn-out expressions. Example: tragó saliva, un sudor frío.',
            defaultOn: false
          },
          {
            id: 'styleHabits',
            label: 'Style habits',
            description: 'The same word repeated close together.',
            defaultOn: true
          }
        ]
      }
    ])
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
    expect(stepById('no-such-step')).toBeUndefined()
  })

  it('reads another catalog when given one', () => {
    expect(stepById('x', [{ ...PIPELINE_STEPS[0]!, id: 'x' }])?.id).toBe('x')
  })
})
