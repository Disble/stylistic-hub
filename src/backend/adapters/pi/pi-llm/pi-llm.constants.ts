/** Name of the only tool the model is given. */
export const SUBMIT = 'submit'

/** The instruction that ends the system prompt, asking the model to answer through the `submit` tool. */
export const SUBMIT_INSTRUCTION = `Answer only by calling the ${SUBMIT} tool.`

/**
 * Pi's provider-neutral `toolChoice` is only `auto` or `none`, so forcing one tool takes each API's
 * own option. An API missing here keeps its default; the answer is still required to be a submit call.
 */
export const FORCED_TOOL_CHOICE: Record<string, unknown> = {
  'anthropic-messages': { type: 'tool', name: SUBMIT },
  'bedrock-converse-stream': { type: 'tool', name: SUBMIT },
  'openai-completions': { type: 'function', function: { name: SUBMIT } },
  'mistral-conversations': { type: 'function', function: { name: SUBMIT } },
  'pi-messages': { type: 'function', function: { name: SUBMIT } },
  'openai-responses': { type: 'function', name: SUBMIT },
  'azure-openai-responses': { type: 'function', name: SUBMIT },
  'google-generative-ai': 'any',
  'google-vertex': 'any',
  'openai-codex-responses': 'required'
}
