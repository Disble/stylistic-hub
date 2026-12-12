import { useEffect } from 'react'
import { modeCompartment } from '../editor-state'
import { modeExtension, syncEditor } from '../markdown-editor/markdown-editor.helpers'
import type { EditorSyncOptions } from './use-editor-sync.types'

/** Pushes the props that change after the editor exists into it: the text or preview, and the view mode. */
export function useEditorSync({ view, value, preview, placeholderLine, mode }: EditorSyncOptions): void {
  useEffect(() => {
    // The view hook's effect ran first in this commit, so the view exists.
    syncEditor(view.current!, value, preview, placeholderLine)
  }, [view, value, preview, placeholderLine])

  useEffect(() => {
    view.current!.dispatch({ effects: modeCompartment.reconfigure(modeExtension(mode)) })
  }, [view, mode])
}
