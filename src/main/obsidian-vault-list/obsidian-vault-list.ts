import { readFile, stat } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { isFolder } from './obsidian-vault-list.helpers'
import { obsidianConfigSchema } from './obsidian-vault-list.schema'

/**
 * Whether Obsidian is on this computer: it keeps its own list of vaults (`file`, its `obsidian.json`) once it has
 * run. With no list there is no vault for its plugin to go in either.
 */
export async function obsidianFound(file: string): Promise<boolean> {
  return (await stat(file).catch(() => undefined))?.isFile() ?? false
}

/**
 * The vaults in Obsidian's own list (`file`, its `obsidian.json`) that still exist with a `.obsidian` folder.
 * Read-only; a missing, unreadable or unexpected file gives an empty list.
 */
export async function readVaultList(file: string): Promise<string[]> {
  const parsed = await readFile(file, 'utf8')
    .then((text) => obsidianConfigSchema.safeParse(JSON.parse(text)))
    .catch(() => undefined)
  if (!parsed?.success) return []
  const paths = Object.values(parsed.data.vaults).map(({ path }) => path)
  const checked = await Promise.all(
    paths.map(async (path) =>
      isAbsolute(path) && (await isFolder(join(path, '.obsidian'))) ? path : undefined
    )
  )
  return checked.filter((path) => path !== undefined)
}
