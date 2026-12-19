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
    'One analysis in full: every step in time order with everything the record keeps (system prompt, input and output included) and the suggestions it produced, each with its decision. Fails when nothing was recorded for the id.'
} as const
