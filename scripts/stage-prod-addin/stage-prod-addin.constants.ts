import { resolve } from 'node:path'

/** The add-in id Word knows the installed hub's add-in by; development keeps stylistic-addon's own id. */
export const PRODUCTION_ID = '5d0c6b1e-7f2a-4c3e-9b8d-1a2f3e4c5d6e'

/** The identity the hub ships with: manifest resource name to the text it must carry. */
export const SHELL = resolve('resources/addin-shell/manifest.json')

/** What `bun run addin:bundle` produced. */
export const SOURCE = resolve('resources/addin')

/** What electron-builder packs as `resources/addin`. */
export const TARGET = resolve('out/addin')
