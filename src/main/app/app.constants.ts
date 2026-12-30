import { join } from 'node:path'
import { app } from 'electron'

/**
 * The Word directory: the session loader plus its trigger document, staged by `bun scripts/stage-word.ts`
 * (run it once for development). Both stay outside the asar archive because PowerShell and Word read them
 * from real file paths. The installer carries no add-in: Word loads the downloaded module (S1).
 */
export const WORD_DIR = app.isPackaged
  ? join(process.resourcesPath, 'word')
  : join(app.getAppPath(), 'out', 'word')

/**
 * The dlexa executable, staged by `bun scripts/stage-dlexa.ts` (run by `bun run dist` and `bun run dist:dir`):
 * shipped beside the Word directory in the installed hub's resources. The backend receives its path in
 * `STYLISTIC_DLEXA_PATH` only when the file exists, so a hub without it starts as before.
 */
export const DLEXA_PATH = app.isPackaged
  ? join(process.resourcesPath, 'dlexa', 'dlexa.exe')
  : join(app.getAppPath(), 'out', 'dlexa', 'dlexa.exe')

/**
 * Where earlier hubs kept their bundled manifest. No file is shipped there any more, but the path is still
 * passed to the Word integration so a registration an earlier hub left behind is removed, not kept (S1).
 */
export const LEGACY_ADDIN_MANIFEST = app.isPackaged
  ? join(process.resourcesPath, 'addin', 'manifest.xml')
  : join(app.getAppPath(), 'resources', 'addin', 'manifest.xml')

/** Windows starts the hub with this flag at sign-in; it then runs in the tray without opening a window. */
export const BACKGROUND_FLAG = '--background'

/**
 * The name Electron gave the hub's Windows startup entry before the app set its own user model id: earlier hubs
 * left it beside the current entry, and Windows started the hub twice at sign-in.
 */
export const LEGACY_STARTUP_NAME = 'electron.app.Stylistic Hub'
