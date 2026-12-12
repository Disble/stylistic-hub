import serverManifest from '../../backend/package.json'

/** Version of the Local server component, released on its own from `src/backend/` (S6). */
export const SERVER_VERSION: string = serverManifest.version
