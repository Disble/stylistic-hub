import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { BrowserWindow, shell, type WebContents } from 'electron'
import { safeExternalUrl } from '../../shared/login/external-link'
import { restrictPermissions } from '../voice'

/**
 * Keeps the hub window on its own page: a navigation to anywhere else (a link that was not opened in a new window)
 * is stopped, and an http(s) address opens in the default browser instead. Reloading the page is not leaving it.
 */
export function keepInWindow(contents: Pick<WebContents, 'on'>, appUrl: string): void {
  contents.on('will-navigate', (event, url) => {
    if (!leavesApp(url, appUrl)) return
    event.preventDefault()
    const safe = safeExternalUrl(url)
    if (safe) void shell.openExternal(safe)
  })
}

/** Whether going to `url` leaves the page at `appUrl`; the same page with another hash or query stays. */
export function leavesApp(url: string, appUrl: string): boolean {
  try {
    const target = new URL(url)
    const app = new URL(appUrl)
    return target.origin !== app.origin || target.pathname !== app.pathname
  } catch {
    return true
  }
}

/** Opens the hub window with an isolated, sandboxed renderer. */
export function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    title: 'Stylistic Hub',
    backgroundColor: '#f1efed',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })

  window.once('ready-to-show', () => window.show())

  // External links open in the default browser, never inside the hub window, and only http(s):
  // sign-in pages come from providers, so a `file:` or custom-scheme link is never opened.
  window.webContents.setWindowOpenHandler(({ url }) => {
    const safe = safeExternalUrl(url)
    if (safe) void shell.openExternal(safe)
    return { action: 'deny' }
  })

  const devServerUrl = process.env['ELECTRON_RENDERER_URL']
  const rendererFile = join(import.meta.dirname, '../renderer/index.html')
  keepInWindow(window.webContents, devServerUrl ?? pathToFileURL(rendererFile).href)
  // Only this page, in this window, may use the microphone, and for audio alone; see restrictPermissions.
  restrictPermissions(window.webContents.session, {
    contentsId: window.webContents.id,
    url: devServerUrl ?? pathToFileURL(rendererFile).href
  })
  if (devServerUrl) {
    void window.loadURL(devServerUrl)
  } else {
    void window.loadFile(rendererFile)
  }

  return window
}
