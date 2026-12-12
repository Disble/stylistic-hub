import { markdown } from '@codemirror/lang-markdown'
import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { buildSourceDecorations } from './source-preview.helpers'

describe('buildSourceDecorations', () => {
  it('bolds heading lines and greys the Markdown marks, leaving the text as written', () => {
    const state = EditorState.create({ doc: '## PATRONES\n\n- 🔴 Una regla\n', extensions: [markdown()] })
    const found: string[] = []

    buildSourceDecorations(state).between(0, state.doc.length, (from, to, value) => {
      found.push(`${(value.spec as { class: string }).class}:${state.sliceDoc(from, to)}`)
    })

    expect(found).toEqual(['cm-src-heading:', 'cm-src-mark:##', 'cm-src-mark:-'])
  })
})
