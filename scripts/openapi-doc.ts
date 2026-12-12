// Writes the API v1 OpenAPI document of a source tree to a file, without starting the server, so CI can diff
// the current contract against the last server release's (docs/development.md#continuous-integration).
// Usage: bun scripts/openapi-doc.ts <tree root> <out.json>
// The tree root is this repository or an extracted copy of an older `src/` placed inside it, so its imports
// resolve against this repository's node_modules.
import { existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Writes the OpenAPI document of the tree at `root` to `out`. API v1 lives in `api-v1/index.ts` since it was
 * split into role files and in `api-v1.ts` before, and an older release's tree is read as it shipped.
 */
export async function writeOpenApiDoc(root: string | undefined, out: string | undefined): Promise<void> {
  if (!root || !out) throw new Error('Usage: bun scripts/openapi-doc.ts <tree root> <out.json>')
  const folder = resolve(root, 'src/backend/adapters/http/api-v1/index.ts')
  const file = existsSync(folder) ? folder : resolve(root, 'src/backend/adapters/http/api-v1.ts')
  // The route definitions of that tree; the services are never called to describe them.
  const { apiV1 } = await import(pathToFileURL(file).href)
  // Built with empty services: only its routes and schemas are read. An older tree ignores what it lacks.
  const api = apiV1({
    serverVersion: '0.0.0',
    analyses: {},
    feedback: {},
    documents: {},
    profile: {},
    preferences: {},
    modules: []
  })
  const response = await api.request('/openapi.json')
  if (!response.ok) throw new Error(`GET /openapi.json answered ${response.status}`)
  writeFileSync(out, `${JSON.stringify(await response.json(), null, 2)}\n`)
}

await writeOpenApiDoc(...(process.argv.slice(2) as [string | undefined, string | undefined]))
