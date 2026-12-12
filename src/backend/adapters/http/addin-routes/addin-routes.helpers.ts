import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { LOCAL_ASSET } from './addin-routes.constants'

/**
 * Adds each of the build's own files' modification time to its URL. Webpack names them the same in
 * every build and Word's WebView keeps them, so without this a new build would run old scripts.
 */
export async function versionAssets(html: string, dir: string): Promise<string> {
  const versions = new Map<string, string>()
  for (const [, , path] of html.matchAll(LOCAL_ASSET)) {
    if (!path || versions.has(path)) continue
    const file = await stat(join(dir, path)).catch(() => undefined)
    if (file) versions.set(path, Math.trunc(file.mtimeMs).toString(36))
  }
  return html.replace(LOCAL_ASSET, (tag, attribute: string, path: string) => {
    const version = versions.get(path)
    return version ? `${attribute}="${path}?v=${version}"` : tag
  })
}
