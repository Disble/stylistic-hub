import { CORRECTION_INSTRUCTIONS_MAX_LENGTH } from '../../profile/preferences'
import type { ModelOption, StepDefinition, StepDescriptor } from './pipeline-catalog.types'

/** The id of every step, so a call site never spells one. */
export const PIPELINE_STEP = {
  manuscript: 'manuscript',
  instructions: 'instructions',
  correction: 'correction',
  suggestions: 'suggestions',
  profileUpdate: 'profile-update',
  feedback: 'feedback',
  profileChat: 'profile-chat'
} as const

/** The id of the option every step that uses a model has. */
export const MODEL_OPTION_ID = 'model'

/** The model option, declared once: the catalog adds it to each step that uses a model. */
export const MODEL_OPTION: ModelOption = { id: MODEL_OPTION_ID, kind: 'model', label: 'Model' }

/** Why a step that uses a model cannot run: no provider is signed in, so no model exists. */
export const NO_MODEL_REASON = 'Sign in to an AI provider to use this step.'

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
    summary: 'The text you send from Word.',
    description:
      'When you press Analyze in Word, the add-in sends the text here. Long chapters are read in sections of about 12,000 characters, so nothing gets skipped and sections can be reviewed at the same time.'
  },
  {
    id: PIPELINE_STEP.instructions,
    group: 'analysis',
    order: 30,
    fixed: false,
    usesModel: true,
    title: 'Your instructions',
    summary: 'What you always want, in your own words.',
    description:
      'A first AI pass that applies what you always want, in your own words, one per line. With no instructions, this step has nothing to do.',
    modelHint: 'A short task: a smaller model usually does it well.',
    options: [
      {
        id: INSTRUCTIONS_OPTION_ID,
        kind: 'text',
        label: 'Instructions, one per line',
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
    summary: 'The main step: suggestions that keep your voice.',
    description:
      "The main step. An AI reads each section with this document's style profile and suggests corrections that keep your voice. Most of your subscription is used here.",
    modelHint: 'The step that matters most. Give it your best model.'
  },
  {
    id: PIPELINE_STEP.suggestions,
    group: 'output',
    order: 50,
    fixed: true,
    usesModel: false,
    title: 'Suggestions in Word',
    summary: 'Track changes with a comment that explains why.',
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
    summary: 'When you ask Pi to change a profile on Profiles.',
    description:
      'On the Profiles screen you can ask Pi to change a style profile in your own words. It is not part of an analysis and runs only when you ask, so it has its own model.',
    modelHint: 'Simple edits work well with a small or local model.'
  }
]

/** The catalog as it is served: every step that uses a model gets the one model option, last. */
export const PIPELINE_STEPS: StepDescriptor[] = STEP_DEFINITIONS.map(({ options = [], ...step }) => ({
  ...step,
  options: step.usesModel ? [...options, MODEL_OPTION] : options
}))
