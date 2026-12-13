import { markdown } from '@codemirror/lang-markdown'
import { ensureSyntaxTree } from '@codemirror/language'
import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { buildLiveDecorations } from './live-preview.helpers'

/** The profile of the design, as far as the live view cares: every kind of line. */
const TEXT = `# Perfil

## PATRONES VIVOS

### Puntuación

- 🔴 Coma de empalme
- 🟡 Vocativos con **énfasis** y \`código\`
- Sin severidad

## CRITERIOS

Un párrafo suelto.
`

/** What the live view puts on each line: its classes and style, by 1-based line number, and the ranges it hides. */
function decorate(selectionAt?: number, placeholderLine: number | null = null, text = TEXT) {
  const created = EditorState.create({
    doc: text,
    extensions: [markdown()],
    ...(selectionAt === undefined ? {} : { selection: { anchor: selectionAt } })
  })
  // A new state parses for only 20 ms, so a cold or busy run can see half a tree: finish the parse first.
  ensureSyntaxTree(created, created.doc.length, 5000)
  const state = created.update({}).state
  const lines = new Map<number, { class: string; style: string }>()
  const hidden: [number, number][] = []
  const marks: string[] = []
  buildLiveDecorations(state, selectionAt !== undefined, placeholderLine).between(
    0,
    state.doc.length,
    (from, to, value) => {
      const spec = value.spec as { class?: string; attributes?: { style: string }; widget?: unknown }
      if (spec.attributes)
        lines.set(state.doc.lineAt(from).number, { class: spec.class ?? '', style: spec.attributes.style })
      else if (spec.class === 'cm-blank')
        lines.set(state.doc.lineAt(from).number, { class: 'cm-blank', style: '' })
      else if (spec.class) marks.push(`${spec.class}:${state.sliceDoc(from, to)}`)
      else hidden.push([from, to])
    }
  )
  return { state, lines, hidden, marks }
}

describe('buildLiveDecorations', () => {
  it('classes each line by what it is and hides the blank ones', () => {
    const { lines } = decorate()

    expect([...lines].map(([n, l]) => `${n}:${l.class}`)).toEqual([
      '1:cm-heading cm-heading-1',
      '2:cm-blank',
      '3:cm-heading cm-heading-2',
      '4:cm-blank',
      '5:cm-heading cm-heading-3',
      '6:cm-blank',
      '7:cm-rule cm-sev-red',
      '8:cm-rule cm-sev-amber',
      '9:cm-rule cm-sev-none',
      '10:cm-blank',
      '11:cm-heading cm-heading-2',
      '12:cm-blank',
      '13:',
      '14:cm-blank'
    ])
  })

  it('leaves the larger of the two margins between neighbours as the space above a line', () => {
    const { lines } = decorate()
    const gap = (n: number) => lines.get(n)?.style

    expect(gap(1)).toBe('--cm-gap: 0px')
    // A section after the title: its own 18px, not the title's 14px plus it.
    expect(gap(3)).toBe('--cm-gap: 18px')
    // A subsection after a section: 14px against the section's 8px below.
    expect(gap(5)).toBe('--cm-gap: 14px')
    // The first rule under a subsection: the subsection's 6px; the next rule: none.
    expect(gap(7)).toBe('--cm-gap: 6px')
    expect(gap(8)).toBe('--cm-gap: 0px')
    // A section after rules: its own 18px.
    expect(gap(11)).toBe('--cm-gap: 18px')
  })

  it('hides the list mark and the emoji of a rule, and the inline marks, off the line being edited', () => {
    const { state, hidden } = decorate()
    const hiddenText = hidden.map(([from, to]) => state.sliceDoc(from, to))

    expect(hiddenText).toEqual(expect.arrayContaining(['## ', '- 🔴 ', '- 🟡 ', '- ', '**', '`']))
    expect(hiddenText.filter((t) => t === '**')).toHaveLength(2)
  })

  it('shows the raw line being edited inside the editing frame, with its marks apart', () => {
    const { state, lines, hidden, marks } = decorate(TEXT.indexOf('Vocativos'))

    expect(lines.get(8)?.class).toBe('cm-rule cm-active-line')
    expect(marks).toContain('cm-raw-mark:- 🟡 ')
    // Nothing of that line is hidden; the others still are.
    expect(
      hidden.some(([from]) => state.doc.lineAt(from).number === 8 && state.sliceDoc(from, from + 1) === '-')
    ).toBe(false)
    expect(lines.get(7)?.class).toBe('cm-rule cm-sev-red')
  })

  it('shows a heading raw, in the frame, while the cursor is on it', () => {
    const { lines, marks } = decorate(TEXT.indexOf('PATRONES'))

    expect(lines.get(3)?.class).toBe('cm-heading cm-heading-2 cm-active-line')
    expect(marks).toContain('cm-raw-mark:## ')
  })

  it('keeps a blank line the cursor is on', () => {
    const { lines } = decorate(TEXT.indexOf('\n\n## CRITERIOS') + 1)

    expect(lines.get(10)?.class).toBe('cm-active-line')
  })

  it('keeps the empty line that holds the hint, as a rule row that invites the first one', () => {
    const { lines } = decorate(undefined, 5, '# T\n\n## A\n\n### B\n\n')

    expect(lines.get(6)?.class).toBe('cm-rule cm-rule-hint')
  })
})
