// Counts the tokens of every fixed piece the backend sends to the model, so prompt growth shows up commit by
// commit instead of a year later. The baseline is a vitest file snapshot: a change to any prompt fails the
// suite until the new counts are recorded, and the recorded diff is the growth that change caused.
// Usage: bun run prompt:tokens (compare with the baseline) · bun run prompt:tokens:update (record a change)
import { readFileSync } from 'node:fs'
import { Tokenizer } from 'ai-tokenizer'
import * as claude from 'ai-tokenizer/encoding/claude'
import { buildPrompt } from '../src/backend/analysis/prompts/correct-text.prompt'
import { DOCUMENT_PROFILE_AGENT_INSTRUCTIONS } from '../src/backend/analysis/prompts/document-profile-agent.prompt'
import { buildPreferenceGuidedCorrectionPrompt } from '../src/backend/analysis/prompts/preference-guided-correction.prompt'
import { NORM_SECTIONS } from '../src/backend/analysis/prompts/prompt-sections'
import { STYLISTIC_AGENT_INSTRUCTIONS } from '../src/backend/analysis/prompts/stylistic-agent.prompt'
import { DOCUMENT_FEEDBACK_AGENT_INSTRUCTIONS } from '../src/backend/feedback/prompts/document-feedback-agent.prompt'
import { BASELINE_PATH, EMPTY_PART } from './prompt-tokens/prompt-tokens.constants'
import { correctionSchemaJson } from './prompt-tokens/prompt-tokens.helpers'

/**
 * The tokens of each fixed piece, by name. The Claude encoding stands for every provider: the counts track
 * growth, which any one tokenizer measures the same way, not the bill of a given model.
 */
export function measurePrompts(): Record<string, number> {
  const tokenizer = new Tokenizer(claude)
  const pieces: Record<string, string> = {
    'correction.system': STYLISTIC_AGENT_INSTRUCTIONS,
    'correction.schema': correctionSchemaJson(),
    'correction.prompt': buildPrompt(EMPTY_PART),
    'preference.prompt': buildPreferenceGuidedCorrectionPrompt(EMPTY_PART, null, ''),
    'profile.system': DOCUMENT_PROFILE_AGENT_INSTRUCTIONS,
    'feedback.system': DOCUMENT_FEEDBACK_AGENT_INSTRUCTIONS
  }
  for (const norm of NORM_SECTIONS) pieces[`norm.${/^<([\w-]+)>/.exec(norm.text)?.[1]}`] = norm.text
  return Object.fromEntries(Object.entries(pieces).map(([name, text]) => [name, tokenizer.count(text)]))
}

/** One row per piece: baseline, current and the change, then the fixed cost of a correction call. */
export function report(baseline: Record<string, number>, current: Record<string, number>): string {
  const percent = (before: number | undefined, after: number) =>
    before === undefined
      ? 'new'
      : `${after >= before ? '+' : ''}${(((after - before) / before) * 100).toFixed(1)}%`
  const row = (name: string, before: number | undefined, after: number) =>
    `${name.padEnd(28)}${String(before ?? '-').padStart(8)}${String(after).padStart(8)}${percent(before, after).padStart(9)}`
  const correctionCall = (counts: Record<string, number>) =>
    Object.entries(counts)
      .filter(([name]) => name.startsWith('correction.') || name.startsWith('norm.'))
      .reduce((sum, [, tokens]) => sum + tokens, 0)
  return [
    `${'piece'.padEnd(28)}${'base'.padStart(8)}${'now'.padStart(8)}${'change'.padStart(9)}`,
    ...Object.entries(current).map(([name, tokens]) => row(name, baseline[name], tokens)),
    row('correction call, all norms', correctionCall(baseline), correctionCall(current))
  ].join('\n')
}

if ((process.argv[1] ?? '').split(/[\\/]/).pop() === 'prompt-tokens.ts') {
  const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8')) as Record<string, number>
  console.log(report(baseline, measurePrompts()))
}
