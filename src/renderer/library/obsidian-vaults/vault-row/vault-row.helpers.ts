/** The step the user does in Obsidian after Stylistic is added to the vault `name`. */
export function trustStep(name: string): string {
  return `Open the ${name} vault in Obsidian. When Obsidian asks, choose “Trust author and enable plugins”. If Obsidian was already open, restart it.`
}

/** A vault's name: the last folder of its path, whichever way the path is spelled. */
export function vaultName(path: string): string {
  return path.replace(/[\\/]+$/, '').replace(/^.*[\\/]/, '')
}
