import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Stands in for `shell.openExternal`, to see what the hub sends to the browser. */
const openExternal = vi.fn()
vi.mock('electron', () => ({ BrowserWindow: class {}, shell: { openExternal } }))
vi.mock('../voice', () => ({ restrictPermissions: vi.fn() }))

/** The helpers under test, loaded after the mocks above. */
const { keepInWindow, leavesApp } = await import('./app.helpers')

/** The page the packaged hub shows. */
const APP = 'file:///D:/hub/resources/app/out/renderer/index.html'

/** A window that lets the test fire its `will-navigate` and see whether the navigation was stopped. */
function navigating() {
  let listener: (event: { preventDefault: () => void }, url: string) => void = () => undefined
  keepInWindow(
    {
      on: ((_name: string, handler: typeof listener) => {
        listener = handler
      }) as never
    },
    APP
  )
  return (url: string) => {
    const preventDefault = vi.fn()
    listener({ preventDefault }, url)
    return preventDefault
  }
}

beforeEach(() => openExternal.mockClear())

describe('leavesApp', () => {
  it('is false for the page itself, a hash of it or a query on it', () => {
    expect(leavesApp(APP, APP)).toBe(false)
    expect(leavesApp(`${APP}#profiles`, APP)).toBe(false)
    expect(leavesApp(`${APP}?x=1`, APP)).toBe(false)
  })

  it('is true for another site, another page or an address that is not one', () => {
    expect(leavesApp('https://example.com/', APP)).toBe(true)
    expect(leavesApp('file:///D:/other.html', APP)).toBe(true)
    expect(leavesApp('not a url', APP)).toBe(true)
  })

  it('compares the dev server by origin and path as well', () => {
    expect(leavesApp('http://localhost:5173/', 'http://localhost:5173/')).toBe(false)
    expect(leavesApp('http://localhost:9999/', 'http://localhost:5173/')).toBe(true)
  })
})

describe('keepInWindow: what each address does', () => {
  it.each([
    ['http://example.com/', true],
    ['https://example.com/a?b=1#c', true]
  ])('sends %s to the default browser and stops the window', (url) => {
    const navigate = navigating()

    expect(navigate(url)).toHaveBeenCalledOnce()
    expect(openExternal).toHaveBeenCalledOnce()
  })

  it.each([
    'file:///C:/Windows/win.ini',
    'javascript:alert(1)',
    'data:text/html,<b>x</b>',
    'mailto:someone@example.com',
    'file:///D:/hub/resources/app/out/renderer/other.html'
  ])('stops %s and opens nothing', (url) => {
    const navigate = navigating()

    expect(navigate(url)).toHaveBeenCalledOnce()
    expect(openExternal).not.toHaveBeenCalled()
  })

  it.each([APP, `${APP}#/profiles`, `${APP}#`, `${APP}?reload=1`])('lets the window go to %s', (url) => {
    const navigate = navigating()

    expect(navigate(url)).not.toHaveBeenCalled()
    expect(openExternal).not.toHaveBeenCalled()
  })
})

describe('keepInWindow', () => {
  it('stops a navigation to a web page and opens it in the default browser', () => {
    const navigate = navigating()

    const stopped = navigate('https://example.com/guide')

    expect(stopped).toHaveBeenCalledOnce()
    expect(openExternal).toHaveBeenCalledWith('https://example.com/guide')
  })

  it('stops a navigation to an address that is not http(s) and opens nothing', () => {
    const navigate = navigating()

    expect(navigate('javascript:alert(1)')).toHaveBeenCalledOnce()
    expect(navigate('file:///C:/Windows/System32/calc.exe')).toHaveBeenCalledOnce()
    expect(openExternal).not.toHaveBeenCalled()
  })

  it('lets the page reload', () => {
    const navigate = navigating()

    expect(navigate(APP)).not.toHaveBeenCalled()
    expect(openExternal).not.toHaveBeenCalled()
  })
})
