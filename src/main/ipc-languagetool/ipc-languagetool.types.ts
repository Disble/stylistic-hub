import type { LanguageTool } from '../languagetool'

/** What the LanguageTool IPC serves. */
export type LanguageToolService = Pick<LanguageTool, 'status' | 'ensure' | 'onStatus'>
