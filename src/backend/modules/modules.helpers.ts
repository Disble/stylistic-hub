import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { API_SCOPES, type ApiScope } from '../adapters/http/module-tokens'
import type { modulesSchema } from './modules.schema'
import type { ServedModule } from './modules.types'

/** Whether `scope` is an API route group the backend knows. */
export function knownScope(scope: string): scope is ApiScope {
  return (API_SCOPES as readonly string[]).includes(scope)
}

/** A readable account of what is wrong with a `STYLISTIC_MODULES` value that parsed as JSON. */
export function describeModulesError(error: z.ZodError<z.infer<typeof modulesSchema>>): string {
  return z.prettifyError(error)
}

/** The version `manifest.json` of an Obsidian plugin names; undefined when it is missing, unreadable or names none. */
function pluginVersion(dir: string): string | undefined {
  try {
    const { version } = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as { version?: unknown }
    return typeof version === 'string' && version !== '' ? version : undefined
  } catch {
    return undefined
  }
}

/** The known scopes of module `id`; each unknown one is dropped with a `log` line. */
export function knownScopes(id: string, scopes: string[], log: (message: string) => void): ApiScope[] {
  for (const scope of scopes.filter((scope) => !knownScope(scope))) {
    log(`STYLISTIC_MODULES: module ${id} declares an unknown scope ${scope}, so its token does not get it`)
  }
  return scopes.filter(knownScope)
}

/** An Obsidian plugin: granted its scopes, never served, and dropped with a `log` line when its manifest names no version. */
export function loadPlugin(
  id: string,
  dir: string,
  scopes: string[],
  kind: NonNullable<ServedModule['kind']>,
  log: (message: string) => void
): ServedModule[] {
  const version = pluginVersion(dir)
  if (!version) {
    log(
      `STYLISTIC_MODULES: module ${id} has no version in ${join(dir, 'manifest.json')}, so it is not granted a token`
    )
    return []
  }
  return [{ id, kind, dir, version, scopes: knownScopes(id, scopes, log) }]
}
