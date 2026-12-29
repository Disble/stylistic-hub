/** Exa's hosted MCP endpoint: the only host this adapter ever contacts. */
export const EXA_MCP_URL = 'https://mcp.exa.ai/mcp'

/** The one Exa tool the adapter calls. */
export const EXA_TOOL_NAME = 'web_search_exa'

/** Most results asked of Exa for one query. */
export const EXA_RESULT_LIMIT = 5

/** How long one Exa request may take before it is stopped, in milliseconds. */
export const EXA_TIMEOUT_MS = 20_000

/** Most bytes one Exa reply message may carry. */
export const EXA_MAX_OUTPUT_BYTES = 128_000

/** The fixed goal sent with every search, so no excerpt of the author's text leaves the computer. */
export const EXA_OBJECTIVE =
  'Find authoritative general reference pages for an editorial doubt; prefer normative Spanish-language sources and avoid manuscript text.'

/** The complete result header, in the order Exa writes it. */
export const EXA_RESULT_HEADER = ['Title:', 'URL:', 'Published:', 'Author:', 'Highlights:'] as const

/** The MCP result metadata key Exa uses to report rate limiting in a 200 reply. */
export const EXA_RATE_LIMITED_KEY = 'ai.exa/rateLimited'

/** The client identity this adapter reports to Exa. */
export const EXA_CLIENT_NAME = 'stylistic-hub'

/** The client version this adapter reports to Exa. */
export const EXA_CLIENT_VERSION = '1.0.0'
