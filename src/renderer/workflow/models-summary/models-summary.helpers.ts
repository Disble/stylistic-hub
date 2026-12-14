import type { SummaryCopy } from './models-summary.types'

/** The summary for no model, one shared model, or several models. */
export function summaryCopy(names: string[]): SummaryCopy {
  if (names.length === 0)
    return {
      title: 'No AI model yet',
      text: 'Sign in on AI provider to pick one.',
      action: 'Go to AI provider'
    }
  if (names.length === 1)
    return {
      title: `Every AI step uses ${names[0]}`,
      text: 'Or change it for one step in its panel.',
      action: 'Change for all steps'
    }
  return {
    title: `Your AI steps use ${names.length} models`,
    text: 'Each card shows the model it uses.',
    action: 'Use one model for all steps'
  }
}
