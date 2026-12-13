import type { SummaryCopy } from './models-summary.types'

/** The summary for no model, one shared model, or several models. */
export function summaryCopy(names: string[]): SummaryCopy {
  if (names.length === 0)
    return {
      title: 'No AI model yet',
      text: 'Sign in on AI provider and pick a model. Every AI step will use it.',
      action: 'Go to AI provider'
    }
  if (names.length === 1)
    return {
      title: `Every AI step uses ${names[0]}`,
      text: 'Change it for all steps on AI provider, or for a single step in its panel.',
      action: 'Change for all steps'
    }
  return {
    title: `Your AI steps use ${names.length} models`,
    text: 'Each card shows its model. To go back to one model for everything, pick it on AI provider.',
    action: 'Use one model for all steps'
  }
}
