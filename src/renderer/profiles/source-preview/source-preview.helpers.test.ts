import { markdown } from '@codemirror/lang-markdown'
import { ensureSyntaxTree } from '@codemirror/language'
import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { buildSourceDecorations } from './source-preview.helpers'

describe('buildSourceDecorations', () => {
  it('bolds heading lines and greys the Markdown marks, leaving the text as written', () => {
    const created = EditorState.create({ doc: '## PATRONES\n\n- 🔴 Una regla\n', extensions: [markdown()] })
    // A new state parses for only 20 ms, so a cold or busy run can see half a tree: finish the parse first.
    ensureSyntaxTree(created, created.doc.length, 5000)
    const state = created.update({}).state
    const found: string[] = []

    buildSourceDecorations(state).between(0, state.doc.length, (from, to, value) => {
      found.push(`${(value.spec as { class: string }).class}:${state.sliceDoc(from, to)}`)
    })

    expect(found).toEqual(['cm-src-heading:', 'cm-src-mark:##', 'cm-src-mark:-'])
  })
})
