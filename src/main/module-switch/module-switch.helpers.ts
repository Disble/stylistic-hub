import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readInstalled } from '../updates/install'
import { MANIFEST_VERSION, MODULE_KIND, MODULE_SCOPES } from './module-switch.constants'

/** Whether the backend would serve `dir`: it skips a module with no manifest or version. */
export function servable(dir: string): boolean {
  const manifest = join(dir, 'manifest.xml')
  return existsSync(manifest) && MANIFEST_VERSION.test(readFileSync(manifest, 'utf8'))
}

/** The stable manifest Word registers for module `id` (S4). */
export function stableManifest(componentsRoot: string, id: string): string {
  return join(componentsRoot, id, 'manifest.xml')
}

/**
 * How the backend serves version `version` of installed component `id`: its directory and the known scopes its
 * verified component.json declares in `requires.scopes`; undefined when it is not a servable office-addin module.
 */
export async function servedVersion(
  componentsRoot: string,
  id: string,
  version: string
): Promise<{ dir: string; scopes: string[] } | undefined> {
  const dir = join(componentsRoot, id, version)
  const record = await readInstalled(componentsRoot, id, version).catch(() => undefined)
  if (record?.component.kind !== MODULE_KIND || !servable(dir)) return undefined
  const declared = [record.component.requires['scopes']].flat()
  return { dir, scopes: MODULE_SCOPES.filter((scope) => declared.includes(scope)) }
}
