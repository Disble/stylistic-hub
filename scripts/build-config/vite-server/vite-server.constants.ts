import { builtinModules } from 'node:module'

/**
 * Modules the server component loads at runtime instead of bundling: the Node builtins, and the Pi packages,
 * which are ESM-only and resolve their own files at runtime (as in electron.vite.config.ts), and DuckDB,
 * whose native addon cannot be bundled. `build:server` installs both beside the bundle.
 */
export const serverExternals = [
  /^@earendil-works\/.+/,
  /^@duckdb\/.+/,
  ...builtinModules.flatMap((name) => [name, `node:${name}`])
]
