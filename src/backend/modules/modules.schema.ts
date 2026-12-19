import { isAbsolute } from 'node:path'
import { z } from 'zod'
import { OBSIDIAN_PLUGIN_KIND } from '../../shared/module-kinds'

/**
 * `STYLISTIC_MODULES`: `{ "<id>": { "dir": "<absolute dir>", "scopes": ["<scope>", ...] } }`. Ids follow
 * the component id pattern of the signed documents (`src/shared/signing/documents.ts`), which also keeps
 * them safe in a URL path; scopes are the API route groups the module's `component.json` declares in
 * `requires.scopes`. `kind` is present only for a module that is not an Office add-in: an
 * `obsidian-plugin` is granted its scopes but never served.
 */
export const modulesSchema = z.record(
  z.string().regex(/^[a-z][a-z0-9-]{1,40}$/, 'a component id'),
  z.object({
    dir: z.string().refine(isAbsolute, 'an absolute directory'),
    scopes: z.array(z.string()),
    kind: z.literal(OBSIDIAN_PLUGIN_KIND).optional()
  })
)
