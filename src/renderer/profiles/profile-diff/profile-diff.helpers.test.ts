import { describe, expect, it } from 'vitest'
import { buildDiffView, markedLines } from './profile-diff.helpers'

/** The text of `view` without the words of the given kind. */
function without(view: ReturnType<typeof buildDiffView>, kind: 'added' | 'removed'): string {
  let out = ''
  let at = 0
  for (const mark of view.marks.filter((m) => m.kind === kind)) {
    out += view.text.slice(at, mark.from)
    at = mark.to
  }
  return out + view.text.slice(at)
}

describe('buildDiffView', () => {
  it('marks the replaced word as removed and the new one as added', () => {
    const view = buildDiffView('poner su punto antes de la raya', 'poner su punto después de la raya')

    expect(view.marks.map((m) => [m.kind, view.text.slice(m.from, m.to)])).toEqual([
      ['removed', 'antes'],
      ['added', 'después']
    ])
  })

  it('keeps both texts recoverable from the marked text', () => {
    const before = '- 🔴 Coma de empalme: no unir oraciones.\n- Prefiere comas.\n'
    const after = '- 🔴 Coma de empalme: no unir oraciones simples.\n'
    const view = buildDiffView(before, after)

    expect(without(view, 'added')).toBe(before)
    expect(without(view, 'removed')).toBe(after)
  })

  it('has no marks when nothing changed', () => {
    expect(buildDiffView('same\n', 'same\n')).toEqual({ text: 'same\n', marks: [] })
  })
})

describe('markedLines', () => {
  it('lists each line that holds a mark once, from zero', () => {
    const view = buildDiffView('one\ntwo\nthree\n', 'one\n2\nthree\nfour\n')
    expect(markedLines(view.text, view.marks)).toEqual([1, 3])
  })
})
