// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { builtDocument } from './built-document'

/** The policy the frame carries: nothing loads from anywhere, only inline styles and images given as data. */
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:"

/** What an agent could write to get out of the wrapper or to weaken it. */
const HOSTILE =
  '</iframe></div></body></html><script>top.hub.token()</script>' +
  '<meta http-equiv="Content-Security-Policy" content="default-src *; script-src \'unsafe-inline\'">' +
  '<meta http-equiv="refresh" content="0;url=https://example.test/">' +
  '<base href="https://example.test/"><base target="_top">'

/** The document `html` is wrapped into, parsed the way the frame parses it. */
const parsed = (html: string) => new DOMParser().parseFromString(builtDocument(html), 'text/html')

describe('builtDocument', () => {
  it('puts the policy before anything the agent wrote, and the agent’s markup after the shared style', () => {
    const document = builtDocument('<p>4 of 18</p>')

    expect(document.indexOf(`content="${CSP}"`)).toBeGreaterThan(-1)
    expect(document.indexOf('http-equiv="Content-Security-Policy"')).toBeLessThan(document.indexOf('<style>'))
    expect(document.indexOf('<style>')).toBeLessThan(document.indexOf('<p>4 of 18</p>'))
    expect(parsed('<p>4 of 18</p>').body.innerHTML).toBe('<p>4 of 18</p>')
  })

  it('gives the agent’s markup the hub’s fonts and colors', () => {
    const style = parsed('').head.querySelector('style')?.textContent ?? ''

    expect(style).toContain('Segoe UI')
    expect(style).toContain('#201f1e')
  })

  it('keeps hostile markup in the body: the head, with the policy first, is the same as for an empty card', () => {
    const empty = parsed('')
    const hostile = parsed(HOSTILE)

    expect(hostile.head.innerHTML).toBe(empty.head.innerHTML)
    const policies = [...hostile.querySelectorAll('meta[http-equiv="Content-Security-Policy"]')]
    expect(policies[0]?.getAttribute('content')).toBe(CSP)
    expect(policies[0]?.parentElement).toBe(hostile.head)
    expect(hostile.querySelectorAll('html')).toHaveLength(1)
    expect(hostile.querySelectorAll('body')).toHaveLength(1)
  })

  it('leaves the first base, the one that decides where links go, to the wrapper', () => {
    const bases = [...parsed(HOSTILE).querySelectorAll('base')]

    expect(bases[0]?.parentElement?.tagName).toBe('HEAD')
    expect(bases[0]?.getAttribute('href')).toBeNull()
    expect(bases[0]?.getAttribute('target')).toBe('_blank')
  })
})
