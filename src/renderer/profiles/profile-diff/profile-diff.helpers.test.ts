import { describe, expect, it } from 'vitest'
import { buildDiffView, keepEnding, markedLines } from './profile-diff.helpers'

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

  it('merges changes that only a short word or a space apart into one removed and one added run', () => {
    const view = buildDiffView(
      'Correlación: mantener el pasado siempre.',
      'Correlación: mantén el pretérito siempre.'
    )

    expect(view.marks.map((m) => [m.kind, view.text.slice(m.from, m.to)])).toEqual([
      ['removed', 'mantener el pasado'],
      ['added', 'mantén el pretérito']
    ])
  })

  it('keeps a longer unchanged stretch between two changes unmarked', () => {
    const view = buildDiffView(
      'No usar balance en la estabilidad corporal ni en la lectura.',
      'No usar equilibrio en la estabilidad corporal ni en el texto.'
    )

    expect(view.marks.map((m) => [m.kind, view.text.slice(m.from, m.to)])).toEqual([
      ['removed', 'balance'],
      ['added', 'equilibrio'],
      ['removed', 'la lectura'],
      ['added', 'el texto']
    ])
  })

  it('marks a removed rule whole, and never the line after it', () => {
    const view = buildDiffView(
      '- En las acotaciones.\n- No explicitar sujetos.\n- Prefiere comas.\n',
      '- No explicitar sujetos.\n- Prefiere comas.\n'
    )

    expect(view.marks.map((m) => [m.kind, view.text.slice(m.from, m.to)])).toEqual([
      ['removed', '- En las acotaciones.\n']
    ])
    expect(markedLines(view.text, view.marks)).toEqual([0])
  })

  it('pairs an edited line with its old one when other lines come or go', () => {
    const view = buildDiffView(
      'Coma de empalme: no unir oraciones.\nPrefiere comas parentéticas.\n',
      'Coma de empalme: no unir oraciones simples.\n'
    )

    expect(view.marks.map((m) => [m.kind, view.text.slice(m.from, m.to)])).toEqual([
      ['added', ' simples'],
      ['removed', 'Prefiere comas parentéticas.\n']
    ])
  })

  it('shows a block that is far from the old one as removed lines and added lines', () => {
    const view = buildDiffView('Uno distinto.\nDos.\n', 'Algo nuevo del todo.\n')

    expect(view.marks.map((m) => m.kind)).toEqual(['removed', 'added'])
    expect(markedLines(view.text, view.marks)).toEqual([0, 1, 2])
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

describe('keepEnding', () => {
  it('never adds a trailing line break the base did not have', () => {
    expect(keepEnding('a\nb', 'a\nc\n')).toBe('a\nc')
  })

  it('never drops the trailing line break the base had', () => {
    expect(keepEnding('a\nb\n', 'a\nc')).toBe('a\nc\n')
  })

  it('gives back the base when only the ending differs', () => {
    expect(keepEnding('a\nb\n', 'a\nb')).toBe('a\nb\n')
    expect(keepEnding('a\nb', 'a\nb\n\n')).toBe('a\nb')
  })

  it('keeps a Windows line break ending as the base wrote it', () => {
    expect(keepEnding('a\r\n', 'b')).toBe('b\r\n')
  })
})
