/** The API route groups a module can be granted, one per resource of API v1 (docs/api.md#scopes). */
export const API_SCOPES = [
  'status',
  'documents',
  'analyses',
  'feedback',
  'preferences',
  'modules',
  'diagnostics',
  'observability'
] as const
