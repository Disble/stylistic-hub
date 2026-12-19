import type { Session } from 'electron'
import { describe, expect, it } from 'vitest'
import { restrictPermissions } from './permissions'
import type { OwnPage, PermissionDetails } from './permissions.types'

/** The packaged hub window: contents 3, its renderer file. */
const PACKAGED: OwnPage = { contentsId: 3, url: 'file:///C:/Hub/resources/app.asar/out/renderer/index.html' }
/** The hub window of `bun run dev`. */
const DEV: OwnPage = { contentsId: 3, url: 'http://localhost:5173/' }

/** The two handlers `restrictPermissions` installs, so a test can ask them like Chromium does. */
function install(own: OwnPage) {
  let request: (...args: never[]) => void = () => undefined
  let check: (...args: never[]) => boolean = () => false
  const session = {
    setPermissionRequestHandler: (handler: typeof request) => void (request = handler),
    setPermissionCheckHandler: (handler: typeof check) => void (check = handler)
  } as unknown as Session
  restrictPermissions(session, own)
  return {
    /** Asks the way a getUserMedia call does and answers whether it was granted. */
    asks(contentsId: number, permission: string, details: PermissionDetails): boolean {
      let granted: boolean | undefined
      ;(request as (...args: unknown[]) => void)(
        { id: contentsId },
        permission,
        (answer: boolean) => (granted = answer),
        details
      )
      return granted === true
    },
    /** Asks the way `enumerateDevices` and the permission query do. */
    checks(contentsId: number | null, permission: string, details: PermissionDetails): boolean {
      return (check as (...args: unknown[]) => boolean)(
        contentsId === null ? null : { id: contentsId },
        permission,
        '',
        details
      )
    }
  }
}

/** The page asking for the microphone: its own, in the top frame. */
const OWN_AUDIO: PermissionDetails = {
  requestingUrl: PACKAGED.url,
  isMainFrame: true,
  mediaTypes: ['audio']
}

describe('restrictPermissions', () => {
  it('grants audio to the hub window on its own page, packaged or in development', () => {
    expect(install(PACKAGED).asks(3, 'media', OWN_AUDIO)).toBe(true)
    expect(
      install(PACKAGED).asks(3, 'media', { ...OWN_AUDIO, requestingUrl: `${PACKAGED.url}#/profiles` })
    ).toBe(true)
    const dev = install(DEV)
    expect(dev.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'http://localhost:5173/index.html' })).toBe(
      true
    )
  })

  it('denies video, and audio asked for together with video', () => {
    const hub = install(PACKAGED)

    expect(hub.asks(3, 'media', { ...OWN_AUDIO, mediaTypes: ['video'] })).toBe(false)
    expect(hub.asks(3, 'media', { ...OWN_AUDIO, mediaTypes: ['audio', 'video'] })).toBe(false)
    expect(hub.asks(3, 'media', { ...OWN_AUDIO, mediaTypes: [] })).toBe(false)
    expect(hub.asks(3, 'media', { requestingUrl: PACKAGED.url, isMainFrame: true })).toBe(false)
  })

  it('denies a page that is not the hub’s own: another origin, another file, a subframe', () => {
    const hub = install(PACKAGED)

    expect(hub.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'https://evil.example/' })).toBe(false)
    expect(hub.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'file:///C:/elsewhere/index.html' })).toBe(
      false
    )
    expect(hub.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'http://localhost:5173/' })).toBe(false)
    expect(hub.asks(3, 'media', { ...OWN_AUDIO, isMainFrame: false })).toBe(false)
    expect(hub.asks(3, 'media', { isMainFrame: true, mediaTypes: ['audio'] })).toBe(false)
    expect(hub.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'not a url' })).toBe(false)
    const dev = install(DEV)
    expect(dev.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'http://localhost:9999/' })).toBe(false)
    expect(dev.asks(3, 'media', { ...OWN_AUDIO, requestingUrl: 'file:///C:/Hub/index.html' })).toBe(false)
  })

  it('denies another window of the same page', () => {
    expect(install(PACKAGED).asks(4, 'media', OWN_AUDIO)).toBe(false)
  })

  it('denies every permission other than media', () => {
    const hub = install(PACKAGED)

    for (const permission of ['geolocation', 'notifications', 'clipboard-read', 'midi', 'openExternal']) {
      expect(hub.asks(3, permission, OWN_AUDIO)).toBe(false)
    }
  })

  it('denies every permission kind other than media from the own page, in the check', () => {
    const hub = install(PACKAGED)
    const own: PermissionDetails = { requestingUrl: PACKAGED.url, isMainFrame: true, mediaType: 'audio' }

    for (const kind of [
      'clipboard-read',
      'notifications',
      'midi',
      'openExternal',
      'display-capture',
      'geolocation'
    ]) {
      expect(hub.checks(3, kind, own)).toBe(false)
    }
  })

  it('denies a check from a subframe, with no frame information, or with no URL', () => {
    const hub = install(PACKAGED)

    expect(
      hub.checks(3, 'media', { requestingUrl: PACKAGED.url, isMainFrame: false, mediaType: 'audio' })
    ).toBe(false)
    expect(hub.checks(3, 'media', { requestingUrl: PACKAGED.url, mediaType: 'audio' })).toBe(false)
    expect(hub.checks(3, 'media', { isMainFrame: true, mediaType: 'audio' })).toBe(false)
  })

  it('denies look-alike origins of the dev server', () => {
    const hub = install(DEV)

    for (const requestingUrl of [
      'http://localhost:5173@evil.example/',
      'https://localhost:5173/',
      'http://localhost.evil.example:5173/'
    ]) {
      expect(hub.checks(3, 'media', { requestingUrl, isMainFrame: true, mediaType: 'audio' })).toBe(false)
      expect(hub.asks(3, 'media', { requestingUrl, isMainFrame: true, mediaTypes: ['audio'] })).toBe(false)
    }
  })

  it('answers the permission checks the same way: audio for the hub window only', () => {
    const hub = install(PACKAGED)
    const audio: PermissionDetails = { requestingUrl: PACKAGED.url, isMainFrame: true, mediaType: 'audio' }

    expect(hub.checks(3, 'media', audio)).toBe(true)
    expect(hub.checks(3, 'media', { ...audio, mediaType: 'video' })).toBe(false)
    expect(hub.checks(3, 'media', { ...audio, mediaType: 'unknown' })).toBe(false)
    expect(hub.checks(3, 'media', { ...audio, requestingUrl: 'https://evil.example/' })).toBe(false)
    expect(hub.checks(4, 'media', audio)).toBe(false)
    expect(hub.checks(null, 'media', audio)).toBe(false)
    expect(hub.checks(3, 'geolocation', audio)).toBe(false)
  })

  it('lets the hub window write to the clipboard, for its Copy buttons, and nothing more', () => {
    const hub = install(PACKAGED)
    const own: PermissionDetails = { requestingUrl: PACKAGED.url, isMainFrame: true }

    expect(hub.asks(3, 'clipboard-sanitized-write', own)).toBe(true)
    expect(hub.checks(3, 'clipboard-sanitized-write', own)).toBe(true)
    expect(hub.asks(3, 'clipboard-read', own)).toBe(false)
    expect(hub.checks(3, 'clipboard-read', own)).toBe(false)
    expect(hub.asks(3, 'clipboard-sanitized-write', { ...own, requestingUrl: 'https://evil.example/' })).toBe(
      false
    )
    expect(hub.asks(3, 'clipboard-sanitized-write', { ...own, isMainFrame: false })).toBe(false)
    expect(hub.asks(4, 'clipboard-sanitized-write', own)).toBe(false)
    expect(hub.checks(null, 'clipboard-sanitized-write', own)).toBe(false)
  })
})
