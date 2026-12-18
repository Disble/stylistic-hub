import { mkdir, readFile, realpath, stat } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { writeAtomic } from '../updates/state'
import { COMMUNITY_PLUGINS_FILE, pending } from './obsidian-plugin.constants'

/** Whether two paths name the same folder (Windows paths ignore case; the hub runs on Windows only). */
export function samePath(a: string, b: string): boolean {
  return resolve(a).toLowerCase() === resolve(b).toLowerCase()
}

/** Whether `path` is a folder. */
export async function isFolder(path: string): Promise<boolean> {
  return (await stat(path).catch(() => undefined))?.isDirectory() ?? false
}

/** A vault's `.obsidian` folder, where everything the hub writes goes. */
export function obsidianDir(vault: string): string {
  return join(vault, '.obsidian')
}

/** The plugin folder of module `id` in `vault`; throws, before anything touches the disk, when `id` climbs out of `plugins`. */
function pluginDirIn(vault: string, id: string): string {
  const plugins = resolve(obsidianDir(vault), 'plugins')
  const dir = resolve(plugins, id)
  if (!dir.startsWith(`${plugins}${sep}`)) throw new Error(`${dir} leads outside ${plugins}`)
  return dir
}

/** Reads `file` as text; undefined when it does not exist. */
export async function readText(file: string): Promise<string | undefined> {
  return readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined
    throw error
  })
}

/** Writes `text` to `file` unless it already holds exactly that; true when it wrote. */
export async function writeIfChanged(file: string, text: string): Promise<boolean> {
  if ((await readText(file)) === text) return false
  await writeAtomic(file, text)
  return true
}

/** Throws when plugin folder `dir` does not really lie inside the vault's `.obsidian` folder (a planted link). */
async function assertInside(vault: string, dir: string): Promise<void> {
  const [inside, base] = await Promise.all([realpath(dir), realpath(obsidianDir(vault))])
  if (!`${inside}${sep}`.toLowerCase().startsWith(`${base}${sep}`.toLowerCase()))
    throw new Error(`${dir} leads outside ${obsidianDir(vault)}`)
}

/** Creates the plugin folder of `id` in `vault`, checked to lie inside `.obsidian`, so a link planted there cannot send a write elsewhere. */
export async function ensurePluginDir(vault: string, id: string): Promise<string> {
  const dir = pluginDirIn(vault, id)
  // The parent first: a link planted as `plugins` must be refused before anything is created behind it.
  await mkdir(dirname(dir), { recursive: true })
  await assertInside(vault, dirname(dir))
  await mkdir(dir, { recursive: true })
  await assertInside(vault, dir)
  return dir
}

/** The plugin folder of `id` in `vault` when it exists and lies inside `.obsidian`; undefined when it does not exist. */
export async function existingPluginDir(vault: string, id: string): Promise<string | undefined> {
  const dir = pluginDirIn(vault, id)
  if (!(await isFolder(dir))) return undefined
  await assertInside(vault, dir)
  return dir
}

/** The ids of a vault's `community-plugins.json`; empty when it has none. Throws when it is not a list of ids. */
export async function readCommunityIds(vault: string): Promise<string[]> {
  const text = await readText(join(obsidianDir(vault), COMMUNITY_PLUGINS_FILE))
  if (text === undefined) return []
  const ids: unknown = JSON.parse(text)
  if (!Array.isArray(ids) || ids.some((entry) => typeof entry !== 'string'))
    throw new Error(`${COMMUNITY_PLUGINS_FILE} in ${vault} is not a list of plugin ids`)
  return ids as string[]
}

/** Writes the vault's community plugin ids when they differ from what the file holds. */
export async function writeCommunityIds(vault: string, ids: string[]): Promise<void> {
  await writeIfChanged(join(obsidianDir(vault), COMMUNITY_PLUGINS_FILE), `${JSON.stringify(ids, null, 2)}\n`)
}

/** The hub's record of the vaults each module is installed in; empty when it is missing or unreadable. */
export async function readRecord(file: string): Promise<Record<string, string[]>> {
  try {
    const record: unknown = JSON.parse((await readText(file)) ?? '{}')
    if (typeof record !== 'object' || record === null) return {}
    return Object.fromEntries(
      Object.entries(record).filter(
        (entry): entry is [string, string[]] =>
          Array.isArray(entry[1]) && entry[1].every((path) => typeof path === 'string')
      )
    )
  } catch {
    return {}
  }
}

/** Reads the record, lets `change` edit it and writes it back atomically, after the edits already waiting. */
export function editRecord(file: string, change: (record: Record<string, string[]>) => void): Promise<void> {
  const run = async () => {
    const record = await readRecord(file)
    change(record)
    await mkdir(dirname(file), { recursive: true })
    await writeAtomic(file, `${JSON.stringify(record, null, 2)}\n`)
  }
  // A failed edit rejects for its caller only: the next one runs after it either way.
  const next = (pending.get(file) ?? Promise.resolve()).then(run, run)
  pending.set(file, next)
  return next
}
