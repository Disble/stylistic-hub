import type { WORD_MODULE_ID as SharedWordModuleId } from '../../shared/bridge'

/** The bridge pins this literal at compile time; renderer dependencies on shared stay type-only. */
export const WORD_MODULE_ID: typeof SharedWordModuleId = 'stylistic-word-addin'

/** The prefix Electron puts before the message of an error thrown by a main-process handler. */
export const IPC_PREFIX = /^Error invoking remote method '[^']*': \w*Error: /

/** Which Word the first add-in works with, said until the status names the module this Word gets. */
export const DEFAULT_WORKS_WITH = 'Word 2024 or later, and Microsoft 365'
