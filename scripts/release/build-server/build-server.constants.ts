/** Where vite wrote the server bundle. */
export const SERVER_DIR = 'out/server'

/** Copied beside the bundle for the production install: bunfig.toml keeps its node_modules flat, as the zip needs. */
export const SERVER_INSTALL_FILES = ['package.json', 'bun.lock', 'bunfig.toml']

/** Where the workspace packages live (the root package.json's "workspaces"). */
export const WORKSPACES_DIR = 'packages'
