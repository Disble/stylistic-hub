import type { WORD_MODULE_ID as SharedWordModuleId } from '../../shared/bridge'

/** The bridge pins this literal at compile time; renderer dependencies on shared stay type-only. */
export const WORD_MODULE_ID: typeof SharedWordModuleId = 'stylistic-word-addin'
