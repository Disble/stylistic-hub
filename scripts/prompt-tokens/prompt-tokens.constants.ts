import type { StylisticWorkflowInput } from '../../src/backend/analysis/schemas'

/** The token counts last recorded, written by vitest as the file snapshot of `prompt-tokens.test.ts`. */
export const BASELINE_PATH = 'scripts/prompt-tokens/prompt-tokens.baseline.json'

/** An empty fiction part: what every correction call sends before the author's text and profile. */
export const EMPTY_PART: StylisticWorkflowInput = {
  text: '',
  documentUuid: '',
  genero: 'narrativa-literaria'
}
