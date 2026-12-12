import { builtinModules } from 'node:module'

/**
 * Modules the main process loads at runtime instead of bundling. A custom `external`
 * replaces electron-vite's default list, so Electron and the Node builtins are restated.
 * Pi packages are ESM-only and resolve their own files at runtime (same setup as dhub).
 */
export const mainExternals = [
  'electron',
  /^electron\/.+/,
  /^@earendil-works\/.+/,
  ...builtinModules.flatMap((name) => [name, `node:${name}`])
]
