// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isFindKey, rangesOf, reveal } from './use-find.helpers'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('rangesOf', () => {
  it('finds each match in the text of the blocks, ignoring case, and no other text', () => {
    document.body.innerHTML = '<div><p>Hola</p><pre data-find-text="">Hola mundo, HOLA</pre></div>'
    const found = rangesOf(document.body, 'hola').map((range) => range.toString())
    expect(found).toEqual(['Hola', 'HOLA'])
  })

  it('has no match for an empty search, and does not match across overlaps twice', () => {
    document.body.innerHTML = '<pre data-find-text="">aaaa</pre>'
    expect(rangesOf(document.body, '')).toEqual([])
    expect(rangesOf(document.body, 'aa')).toHaveLength(2)
  })
})

describe('reveal', () => {
  /** A match inside a block, with the rectangle it is drawn at. */
  function match(top: number) {
    document.body.innerHTML = '<div id="area"><pre data-find-text="">texto</pre></div>'
    const range = rangesOf(document.body, 'texto')[0]!
    range.getBoundingClientRect = () => new DOMRect(0, top, 10, 20)
    return range
  }

  it('scrolls the ancestor that scrolls so the match is in the middle of what it shows', () => {
    const range = match(700)
    const area = document.getElementById('area')!
    area.style.overflowY = 'auto'
    Object.defineProperty(area, 'scrollHeight', { value: 2000 })
    Object.defineProperty(area, 'clientHeight', { value: 400 })
    area.getBoundingClientRect = () => new DOMRect(0, 100, 300, 400)
    area.scrollBy = vi.fn()

    reveal(range)

    expect(area.scrollBy).toHaveBeenCalledWith({ top: 700 - 100 - (400 - 20) / 2, behavior: 'instant' })
  })

  it('scrolls the page when no ancestor scrolls', () => {
    const range = match(900)
    const page = document.scrollingElement ?? document.documentElement
    page.scrollBy = vi.fn()

    reveal(range)

    expect(page.scrollBy).toHaveBeenCalledWith({
      top: 900 - (window.innerHeight - 20) / 2,
      behavior: 'instant'
    })
  })

  it('does nothing for a range with no element around it', () => {
    const range = document.createRange()
    expect(() => reveal(range)).not.toThrow()
  })
})

describe('isFindKey', () => {
  const key = (init: KeyboardEventInit) => isFindKey(new KeyboardEvent('keydown', init))

  it('is Ctrl+F or Cmd+F in either case, and nothing else', () => {
    expect(key({ key: 'f', ctrlKey: true })).toBe(true)
    expect(key({ key: 'F', metaKey: true })).toBe(true)
    expect(key({ key: 'f' })).toBe(false)
    expect(key({ key: 'f', ctrlKey: true, altKey: true })).toBe(false)
    expect(key({ key: 'g', ctrlKey: true })).toBe(false)
  })
})
