import { closeSearchPanel, findNext, findPrevious, openSearchPanel, search } from '@codemirror/search'
import type { Extension } from '@codemirror/state'
import { keymap } from '@codemirror/view'
import { FIND_SCOPE as SCOPE } from './find-bar.constants'
import { createFindPanel, findTheme } from './find-bar.helpers'

/** Ctrl+F opens the find bar over the editor, Esc closes it, F3 and Ctrl+G move between matches. */
export function findBar(): Extension {
  return [
    search({ top: true, literal: true, createPanel: createFindPanel }),
    keymap.of([
      { key: 'Mod-f', run: openSearchPanel, scope: SCOPE },
      { key: 'F3', run: findNext, shift: findPrevious, scope: SCOPE, preventDefault: true },
      { key: 'Mod-g', run: findNext, shift: findPrevious, scope: SCOPE, preventDefault: true },
      { key: 'Escape', run: closeSearchPanel, scope: SCOPE }
    ]),
    findTheme()
  ]
}
