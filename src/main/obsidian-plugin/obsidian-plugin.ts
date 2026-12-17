// Installs an `obsidian-plugin` module into the vaults the user picks from Obsidian's own list, the way the hub
// registers a Word add-in in developer mode: the files are copied from the verified installed component, the
// module id is added to the vault's `community-plugins.json`, and `data.json` carries the module's own token.
// Everything it writes lies inside `<vault>/.obsidian/`.
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { moduleToken } from '../../shared/signing/module-token'
import { componentSchema } from '../../shared/signing/documents'
import { COMMUNITY_PLUGINS_FILE, DATA_FILE, OWNED_FILES, PLUGIN_FILES } from './obsidian-plugin.constants'
import {
  editRecord,
  ensurePluginDir,
  existingPluginDir,
  isFolder,
  obsidianDir,
  readCommunityIds,
  readRecord,
  readText,
  samePath,
  writeCommunityIds,
  writeIfChanged
} from './obsidian-plugin.helpers'
import type {
  InstalledPlugin,
  ObsidianPluginOptions,
  ObsidianVault,
  VaultsResult
} from './obsidian-plugin.types'

/** The Obsidian vault installer; see the file's header. */
export function createObsidianPlugin({ recordFile, token, vaultList, current, log }: ObsidianPluginOptions) {
  /** The installed module `id`, after checking that `id` is a component id (it becomes a folder name). */
  const installedModule = (id: string): InstalledPlugin => {
    if (!componentSchema.shape.id.safeParse(id).success) throw new Error(`${id} is not a component id`)
    const installed = current(id)
    if (!installed) throw new Error(`${id} is not installed`)
    return installed
  }

  /** The vault of Obsidian's list that `path` names, as the list spells it, checked to hold `.obsidian`. */
  const listedVault = async (path: string): Promise<string> => {
    const vault = (await vaultList()).find((listed) => samePath(listed, path))
    if (vault === undefined) throw new Error(`${path} is not in Obsidian's vault list`)
    if (!(await isFolder(obsidianDir(vault)))) throw new Error(`${path} is not an Obsidian vault`)
    return vault
  }

  /** Brings the plugin folder of `vault` and its `community-plugins.json` up to date with `plugin`. */
  const writeVault = async (vault: string, id: string, plugin: InstalledPlugin): Promise<void> => {
    const files = await Promise.all(
      PLUGIN_FILES.map(async (name) => ({
        name,
        text: await readFile(join(plugin.dir, name), 'utf8').catch(() => {
          throw new Error(`module ${id} ${plugin.version} has no ${name}`)
        })
      }))
    )
    const ids = await readCommunityIds(vault)
    const dir = await ensurePluginDir(vault, id)
    for (const { name, text } of files) await writeIfChanged(join(dir, name), text)
    await writeData(dir, moduleToken(token, id))
    if (!ids.includes(id)) await writeCommunityIds(vault, [...ids, id])
  }

  /** Writes `{ "token": ... }` into `data.json`, keeping any other setting the plugin saved there. */
  const writeData = async (dir: string, moduleSecret: string): Promise<void> => {
    const file = join(dir, DATA_FILE)
    const text = await readText(file)
    let data: Record<string, unknown> = {}
    try {
      const parsed: unknown = JSON.parse(text ?? '{}')
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) data = { ...parsed }
    } catch {
      // A data.json that is not JSON is replaced: it holds nothing the plugin could read.
    }
    if (data['token'] === moduleSecret) return
    await writeIfChanged(file, `${JSON.stringify({ ...data, token: moduleSecret }, null, 2)}\n`)
  }

  /** Removes the files the hub owns from `vault`'s plugin folder and the module id from its community list. */
  const removeFromVault = async (vault: string, id: string): Promise<void> => {
    const dir = await existingPluginDir(vault, id)
    if (dir) for (const name of OWNED_FILES) await rm(join(dir, name), { force: true })
    const ids = await readCommunityIds(vault).catch((error: unknown) => {
      log(`${COMMUNITY_PLUGINS_FILE} in ${vault} was left as it is: ${String(error)}`)
      return undefined
    })
    if (ids?.includes(id))
      await writeCommunityIds(
        vault,
        ids.filter((entry) => entry !== id)
      )
  }

  /** Runs `act` on each vault recorded for `id`; a vault that is gone or fails is skipped and reported. */
  const eachRecorded = async (id: string, act: (vault: string) => Promise<void>): Promise<VaultsResult> => {
    const result: VaultsResult = { updated: [], skipped: [] }
    for (const vault of (await readRecord(recordFile))[id] ?? []) {
      if (!(await isFolder(obsidianDir(vault)))) {
        result.skipped.push(vault)
        continue
      }
      try {
        await act(vault)
        result.updated.push(vault)
      } catch (error) {
        log(`obsidian vault ${vault}: ${String(error)}`)
        result.skipped.push(vault)
      }
    }
    return result
  }

  return {
    /**
     * The vaults of Obsidian's own list, each with whether module `id` is installed in it, then the vaults the hub
     * installed it in whose folder is gone (marked `missing`), so the user can forget them.
     */
    async vaults(id: string): Promise<ObsidianVault[]> {
      const recorded = (await readRecord(recordFile))[id] ?? []
      const listedVaults = (await vaultList()).map((path) => ({
        path,
        installed: recorded.some((vault) => samePath(vault, path))
      }))
      const gone: ObsidianVault[] = []
      for (const path of recorded) {
        if (listedVaults.some((vault) => samePath(vault.path, path)) || (await isFolder(path))) continue
        gone.push({ path, installed: true, missing: true })
      }
      return [...listedVaults, ...gone]
    },
    /** Installs module `id` into `path`, which must be a vault of Obsidian's own list. */
    async install(id: string, path: string): Promise<void> {
      const plugin = installedModule(id)
      const vault = await listedVault(path)
      await writeVault(vault, id, plugin)
      await editRecord(recordFile, (record) => {
        const vaults = record[id] ?? []
        if (!vaults.some((recorded) => samePath(recorded, vault))) record[id] = [...vaults, vault]
      })
    },
    /**
     * Removes module `id` from `path`, which must be a vault of Obsidian's own list. A vault the hub recorded whose
     * folder is gone is only forgotten: nothing is written or deleted at its path.
     */
    async remove(id: string, path: string): Promise<void> {
      if (!componentSchema.shape.id.safeParse(id).success) throw new Error(`${id} is not a component id`)
      const forget = (vault: string) =>
        editRecord(recordFile, (record) => {
          record[id] = (record[id] ?? []).filter((recorded) => !samePath(recorded, vault))
          if (record[id].length === 0) delete record[id]
        })
      const recorded = (await readRecord(recordFile))[id] ?? []
      if (recorded.some((vault) => samePath(vault, path)) && !(await isFolder(path))) return forget(path)
      const vault = await listedVault(path)
      await removeFromVault(vault, id)
      await forget(vault)
    },
    /** After a new version, or at hub start: gives every vault module `id` is installed in its current files and token. */
    async sync(id: string): Promise<VaultsResult> {
      const plugin = installedModule(id)
      return eachRecorded(id, (vault) => writeVault(vault, id, plugin))
    },
    /** After the module is uninstalled: removes it from every vault it was installed in and forgets them. */
    async removeAll(id: string): Promise<VaultsResult> {
      const result = await eachRecorded(id, (vault) => removeFromVault(vault, id))
      await editRecord(recordFile, (record) => {
        delete record[id]
      })
      return result
    }
  }
}
