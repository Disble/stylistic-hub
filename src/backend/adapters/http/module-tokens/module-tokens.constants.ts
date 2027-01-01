/** The API route groups a module can be granted, one per resource of API v1 (docs/api.md#scopes). */
export const API_SCOPES = [
  'status',
  'documents',
  'analyses',
  'feedback',
  'inquiries',
  'preferences',
  'modules',
  'diagnostics',
  'observability'
] as const

/**
 * What the agent's token is derived from. A module's token is derived from `module:<id>`, so a label that
 * does not start with `module:` can never equal one, whatever a module is called.
 */
export const AGENT_TOKEN_LABEL = 'agent:observability'
