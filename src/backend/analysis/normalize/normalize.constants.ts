import type { WorkflowSuggestion } from '../schemas'

/** The categories that claim a norm was broken, which an improvement to correct text never does. */
export const NORMATIVE_CATEGORIES: readonly WorkflowSuggestion['category'][] = ['gramatica', 'ortografia']
