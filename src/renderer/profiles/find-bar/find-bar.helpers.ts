import {
  closeSearchPanel,
  findNext,
  findPrevious,
  getSearchQuery,
  SearchQuery,
  setSearchQuery
} from '@codemirror/search'
import type { EditorState } from '@codemirror/state'
import { EditorView, runScopeHandlers } from '@codemirror/view'
import type { Panel } from '@codemirror/view'
import { tokens } from '@fluentui/react-components'
import { FIND_LABELS } from './find-bar.constants'
import type { MatchCount } from './find-bar.types'

/** Every match of the current search, in document order. */
function matchesOf(state: EditorState): { from: number; to: number }[] {
  const query = getSearchQuery(state)
  if (!query.valid) return []
  const found: { from: number; to: number }[] = []
  const cursor = query.getCursor(state)
  for (let step = cursor.next(); !step.done; step = cursor.next()) found.push(step.value)
  return found
}

/** How many matches the search has and which one is selected. */
function countMatches(state: EditorState): MatchCount {
  const found = matchesOf(state)
  const { from, to } = state.selection.main
  const at = found.findIndex((match) => match.from === from && match.to === to)
  return { total: found.length, current: at < 0 ? undefined : at + 1 }
}

/** The first match that starts at `from` or after it, wrapping to the first of the document; `undefined` when there is none. */
function matchFrom(state: EditorState, from: number): { from: number; to: number } | undefined {
  const found = matchesOf(state)
  return found.find((match) => match.from >= from) ?? found[0]
}

/** What the count says: "3 of 12", "12 matches" when the selection is off the matches, "No matches", or nothing for an empty search. */
function countLabel(state: EditorState): string {
  if (getSearchQuery(state).search === '') return ''
  const { total, current } = countMatches(state)
  if (total === 0) return FIND_LABELS.none
  if (current !== undefined) return `${current} of ${total}`
  return total === 1 ? '1 match' : `${total} matches`
}

/** The bar, and the matches it marks in the text, in the hub's Fluent tokens. */
export function findTheme() {
  return EditorView.theme({
    '.cm-panels': { backgroundColor: 'transparent', color: tokens.colorNeutralForeground1 },
    '.cm-panels.cm-panels-top': { borderBottom: `1px solid ${tokens.colorNeutralStroke2}` },
    '.cm-find': {
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
      padding: '8px 12px',
      backgroundColor: tokens.colorNeutralBackground2,
      fontSize: tokens.fontSizeBase300
    },
    '.cm-find input': {
      flexGrow: 1,
      minWidth: 0,
      height: '28px',
      boxSizing: 'border-box',
      padding: '0 8px',
      color: 'inherit',
      font: 'inherit',
      backgroundColor: tokens.colorNeutralBackground1,
      border: `1px solid ${tokens.colorNeutralStroke1}`,
      borderBottomColor: tokens.colorNeutralStrokeAccessible,
      borderRadius: tokens.borderRadiusMedium,
      outline: 'none'
    },
    '.cm-find input:focus': { borderBottomColor: tokens.colorCompoundBrandStroke },
    '.cm-find-count': {
      minWidth: '64px',
      padding: '0 4px',
      textAlign: 'center',
      whiteSpace: 'nowrap',
      color: tokens.colorNeutralForeground2
    },
    '.cm-find button': {
      width: '28px',
      height: '28px',
      padding: 0,
      color: 'inherit',
      font: 'inherit',
      lineHeight: 1,
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      borderRadius: tokens.borderRadiusMedium,
      cursor: 'pointer'
    },
    '.cm-find button:hover': { backgroundColor: tokens.colorSubtleBackgroundHover },
    '.cm-find button:focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}` },
    '.cm-searchMatch': {
      backgroundColor: tokens.colorPaletteYellowBackground2,
      outline: 'none',
      borderRadius: '2px'
    },
    '.cm-searchMatch.cm-searchMatch-selected': {
      backgroundColor: tokens.colorPaletteDarkOrangeBackground2,
      outline: `1px solid ${tokens.colorPaletteDarkOrangeBorderActive}`
    }
  })
}

/** A bare button of the bar, named for assistive technology and the tooltip. */
function button(label: string, glyph: string, run: () => void): HTMLButtonElement {
  const node = document.createElement('button')
  node.type = 'button'
  node.textContent = glyph
  node.title = label
  node.setAttribute('aria-label', label)
  node.addEventListener('click', run)
  return node
}

/** The find bar: a field, the count, previous and next, and close. It finds; it never replaces. */
export function createFindPanel(view: EditorView): Panel {
  const dom = document.createElement('div')
  dom.className = 'cm-find'
  dom.setAttribute('role', 'search')
  const field = document.createElement('input')
  field.type = 'text'
  field.placeholder = FIND_LABELS.placeholder
  field.setAttribute('aria-label', FIND_LABELS.field)
  field.setAttribute('main-field', 'true')
  field.value = getSearchQuery(view.state).search
  const count = document.createElement('span')
  count.className = 'cm-find-count'
  count.setAttribute('role', 'status')
  count.textContent = countLabel(view.state)
  // Where the typed search looks from: the first match at or after the cursor as the user began to type.
  let origin = view.state.selection.main.from
  dom.append(
    field,
    count,
    button(FIND_LABELS.previous, '↑', () => findPrevious(view)),
    button(FIND_LABELS.next, '↓', () => findNext(view)),
    button(FIND_LABELS.close, '✕', () => closeSearchPanel(view))
  )
  field.addEventListener('input', () => {
    view.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: field.value, literal: true })) })
    const first = matchFrom(view.state, origin)
    if (first) {
      view.dispatch({
        selection: { anchor: first.from, head: first.to },
        effects: EditorView.scrollIntoView(first.from, { y: 'center' })
      })
    }
  })
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.shiftKey) findPrevious(view)
      else findNext(view)
      origin = view.state.selection.main.from
      return
    }
    if (runScopeHandlers(view, event, 'search-panel')) event.preventDefault()
  })
  return {
    dom,
    top: true,
    mount: () => {
      field.focus()
      field.select()
    },
    update: (update) => {
      const query = getSearchQuery(update.state).search
      if (query !== field.value) field.value = query
      count.textContent = countLabel(update.state)
    }
  }
}
