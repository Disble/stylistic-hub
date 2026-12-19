/** Who the endpoint says it is when a client initializes. */
export const MCP_SERVER_INFO = { name: 'stylistic-hub-observability', version: '1' } as const

/** The tools of the endpoint, one per read of the record, by name, described for the agent that picks among them. */
export const MCP_TOOL_DESCRIPTIONS = {
  totals:
    'Totals of what the hub asked the models and what came back, over a period: model requests, tokens by kind, cost, suggestions, and how many the author accepted or rejected. Every filter is optional.',
  breakdown:
    'The same figures grouped by step, model, document, prompt version or suggestion case, category or severity (the required `by`), one row per value, largest token use first, each with the previous period of equal length to compare.',
  series:
    'Tokens and cost per day (in the time zone of the computer) over a period, oldest day first, with the cost split by kind of token: input, cache read and output.',
  analyses:
    'A page of analyses, newest first, each with its document, status, number of model requests, tokens, cost and suggestions. `search` keeps those where any step received or answered that text.',
  requests:
    'A page of model requests, newest first (or longest first), each with its step, model, prompt version, a preview of the text the model received, duration, tokens, cost and how many suggestions it wrote and the author rejected.',
  suggestions:
    "A page of suggestions, newest first, each with its case, category, severity, the step and part that wrote it, its body and the author's latest decision. Also says how many model requests and analyses all the matching suggestions come from.",
  analysis:
    'One analysis: every step in time order with everything the record keeps, except that its system prompt, input and output are given as their length in characters (`textLengths`), and the suggestions it produced, each with its decision. Read a text with `text`. Fails when nothing was recorded for the id.',
  text: "One long text of one step of an analysis, as it was: its `system` prompt, its `input` or its `output`, plain text. Take the step's `id` from `analysis`. Fails when nothing was recorded for the analysis or it has no such step."
} as const

/** The long texts of a step that `analysis` gives as lengths and `text` answers one at a time. */
export const LONG_TEXTS = ['system', 'input', 'output'] as const
