/** The files an `obsidian-plugin` module holds and the hub copies into a vault. */
export const PLUGIN_FILES = ['manifest.json', 'main.js', 'styles.css'] as const

/** The file the hub writes the module's token to, next to the copied files; Obsidian calls it the plugin's data. */
export const DATA_FILE = 'data.json'

/** Every file the hub owns in a plugin folder: it removes these on uninstall and nothing else. */
export const OWNED_FILES = [...PLUGIN_FILES, DATA_FILE] as const

/** Obsidian's list of the plugins a vault enables. */
export const COMMUNITY_PLUGINS_FILE = 'community-plugins.json'

/** The tail of each record file's chain of pending edits, so two edits never overwrite each other. */
export const pending = new Map<string, Promise<unknown>>()
