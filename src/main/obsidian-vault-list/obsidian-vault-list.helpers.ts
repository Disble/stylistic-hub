import { stat } from 'node:fs/promises'
import { join } from 'node:path'

/** Obsidian's own configuration file, which lists its vaults: `%APPDATA%\obsidian\obsidian.json`. */
export function obsidianConfigFile(appData: string): string {
  return join(appData, 'obsidian', 'obsidian.json')
}

/** Whether `path` is a folder. */
export async function isFolder(path: string): Promise<boolean> {
  return (await stat(path).catch(() => undefined))?.isDirectory() ?? false
}
