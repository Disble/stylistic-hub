/**
 * The API scopes the backend accepts in `STYLISTIC_MODULES` (`API_SCOPES` in
 * src/backend/adapters/http/module-tokens/module-tokens.constants.ts; the shell may not import the backend, and a test compares the two).
 * The backend drops an unknown scope with a log line, so a module's other declared scopes are left out here.
 */
export const MODULE_SCOPES = [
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

/** The only module kind served under `/m/<id>/` (ADR 0001 D1). */
export const MODULE_KIND = 'office-addin'

/** The `<Version>` the backend requires in a module's manifest.xml (src/backend/modules.ts). */
export const MANIFEST_VERSION = /<Version>\s*([^<\s]+)\s*<\/Version>/

/** The kind of an Obsidian plugin module: copied into vaults, never served under `/m/` nor registered in Word. */
export { OBSIDIAN_PLUGIN_KIND as PLUGIN_KIND } from '../../shared/module-kinds'
