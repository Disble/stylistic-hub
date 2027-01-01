import { CORRECTION_INSTRUCTIONS_MAX_LENGTH } from '../../profile/preferences'
import type { ModelOption, StepDefinition, StepDescriptor } from './pipeline-catalog.types'

/** The id of every step, so a call site never spells one. */
export const PIPELINE_STEP = {
  manuscript: 'manuscript',
  staticCheck: 'static-check',
  instructions: 'instructions',
  correction: 'correction',
  suggestions: 'suggestions',
  profileUpdate: 'profile-update',
  feedback: 'feedback',
  profileChat: 'profile-chat',
  editorialInquiry: 'editorial-inquiry'
} as const

/** The pictures a step's card can show; the renderer maps each name to a drawing, so a step never names a component. */
export const STEP_ICONS = [
  'document',
  'checks',
  'instructions',
  'sparkle',
  'comment',
  'feedback',
  'person',
  'assist'
] as const

/** The id of the option every step that uses a model has. */
export const MODEL_OPTION_ID = 'model'

/** The model option, declared once: the catalog adds it to each step that uses a model. */
export const MODEL_OPTION: ModelOption = { id: MODEL_OPTION_ID, kind: 'model', label: 'Model' }

/** Why a step that uses a model cannot run: no provider is signed in, so no model exists. */
export const NO_MODEL_REASON = 'Sign in to an AI provider to use this step.'

/** The id of the fast-mode switch of the correction step. */
const FAST_MODE_OPTION_ID = 'fast-mode'

/** The id of the Quick checks option that holds one switch per group of checks. */
export const STATIC_CHECK_GROUPS_OPTION_ID = 'groups'

/** The id of the text option that holds the correction instructions. */
export const INSTRUCTIONS_OPTION_ID = 'instructions'

/**
 * Every step of the analysis pipeline as it runs today, in the order the canvas draws them. The
 * orders leave room for a step that lands between two of them. A new step is its workflow step plus
 * one entry here; the catalog only describes the pipeline, OpenWorkflow still runs it.
 */
const STEP_DEFINITIONS: StepDefinition[] = [
  {
    id: PIPELINE_STEP.manuscript,
    group: 'input',
    order: 10,
    fixed: true,
    usesModel: false,
    title: 'Your manuscript',
    icon: 'document',
    summary: 'Arrives from Word and is read in sections.',
    description:
      'When you press Analyze in Word, the add-in sends the text here. Long chapters are read in sections of about 12,000 characters, so nothing gets skipped and sections can be reviewed at the same time.'
  },
  {
    id: PIPELINE_STEP.staticCheck,
    group: 'analysis',
    order: 20,
    fixed: false,
    usesModel: false,
    title: 'Quick checks',
    icon: 'checks',
    summary: 'Spelling and common slips, without AI.',
    description:
      "Fast checks that run on your computer, without AI. Turn off the ones you don't want to hear about.",
    options: [
      {
        id: STATIC_CHECK_GROUPS_OPTION_ID,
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
    ]
  },
  {
    id: PIPELINE_STEP.instructions,
    group: 'analysis',
    order: 30,
    fixed: false,
    usesModel: true,
    title: 'Your instructions',
    icon: 'instructions',
    summary: 'A first pass that follows what you asked for.',
    description:
      'A first AI pass that applies what you always want, in your own words, one per line. With no instructions, this step has nothing to do.',
    modelHint: 'A short task: a smaller model usually does it well.',
    options: [
      {
        id: INSTRUCTIONS_OPTION_ID,
        kind: 'text',
        label: 'Instructions for every analysis',
        placeholder: 'Example: Keep my dialogue punctuation as it is.',
        maxLength: CORRECTION_INSTRUCTIONS_MAX_LENGTH
      }
    ]
  },
  {
    id: PIPELINE_STEP.correction,
    group: 'analysis',
    order: 40,
    fixed: false,
    usesModel: true,
    title: 'Style review',
    icon: 'sparkle',
    summary: 'Reads with your style profile and suggests changes.',
    description:
      "The main step. An AI reads each section with this document's style profile and suggests corrections that keep your voice. Most of your subscription is used here.",
    modelHint: 'The step that matters most. Give it your best model.',
    options: [
      MODEL_OPTION,
      {
        id: FAST_MODE_OPTION_ID,
        kind: 'fastMode',
        label: 'Fast mode',
        description:
          'Answers sooner; may use more of your subscription. Applies to every step whose model supports it.'
      }
    ]
  },
  {
    id: PIPELINE_STEP.suggestions,
    group: 'output',
    order: 50,
    fixed: true,
    usesModel: false,
    title: 'Suggestions in Word',
    icon: 'comment',
    summary: 'Track changes and comments you accept or reject.',
    description:
      'Each suggestion arrives as a track change with a comment that explains why. Only changes Word can place cleanly reach you; overlapping ones are merged or left out.'
  },
  {
    id: PIPELINE_STEP.feedback,
    group: 'learning',
    order: 60,
    fixed: false,
    usesModel: true,
    title: 'Learn from your replies',
    icon: 'feedback',
    summary: 'When you accept or reject a suggestion with a comment.',
    description:
      'When you accept or reject a suggestion and leave a comment, an AI reads it and decides whether the style profile should change. Without a comment, nothing is sent.',
    modelHint: 'Short and occasional. A small, cheap model is enough.'
  },
  {
    id: PIPELINE_STEP.profileUpdate,
    group: 'learning',
    order: 70,
    fixed: false,
    usesModel: true,
    title: 'Learn your style',
    icon: 'person',
    summary: "After each analysis, updates this document's style profile.",
    description:
      "After you get your suggestions, an AI updates this document's style profile, so the next review knows your manuscript better.",
    modelHint: 'Runs once per analysis, in the background. A smaller model saves your main subscription.'
  },
  {
    id: PIPELINE_STEP.profileChat,
    group: 'on-request',
    order: 80,
    fixed: false,
    usesModel: true,
    title: 'Edit profiles with Pi',
    icon: 'assist',
    summary: 'When you ask Pi to change a profile on Profiles.',
    description:
      'On the Profiles screen you can ask Pi to change a style profile in your own words. It is not part of an analysis and runs only when you ask, so it has its own model.',
    modelHint: 'Simple edits work well with a small or local model.'
  },
  {
    id: PIPELINE_STEP.editorialInquiry,
    group: 'on-request',
    order: 90,
    fixed: false,
    usesModel: true,
    title: 'Ask about a suggestion',
    icon: 'assist',
    summary: 'When you ask a question about a suggestion.',
    description:
      'You can ask about a suggestion and compare alternatives before you decide. An AI answers from the suggestion and the text around it, without external sources, and never changes the suggestion.',
    modelHint: 'Runs only when you ask. A stronger model gives better-reasoned answers.'
  }
]

/** The catalog as it is served: every step that uses a model gets the one model option, last unless it lists it. */
export const PIPELINE_STEPS: StepDescriptor[] = STEP_DEFINITIONS.map(({ options = [], ...step }) => ({
  ...step,
  // A step lists its model option where it wants it among its other options; otherwise it comes last.
  options:
    step.usesModel && !options.some((option) => option.id === MODEL_OPTION_ID)
      ? [...options, MODEL_OPTION]
      : options
}))
