/** The server's component id in the catalog and under `components/`. */
export const SERVER_ID = 'server'

/** The file a server component forks (scripts/release/build-server.ts). */
export const ENTRY = 'entry.js'

/** `backups/stylistic-schema<from>-<UTC yyyymmddHHMMss>.db`, as database.ts names them. */
export const BACKUP_NAME = /^stylistic-schema(\d+)-(\d{14})\.db$/
