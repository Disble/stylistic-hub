import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { EditorState, type Extension } from '@codemirror/state'
import { EditorView, keymap, lineNumbers } from '@codemirror/view'
import { tokens } from '@fluentui/react-components'
import {
  fromProps,
  modeCompartment,
  placeholderField,
  previewField,
  readOnlyCompartment,
  setPlaceholderLine,
  setPreview
} from '../editor-state'
import type { EditorPreview } from '../editor-state'
import { findBar } from '../find-bar'
import { livePreview } from '../live-preview/live-preview'
import { sourcePreview } from '../source-preview'
import { ACTION_HEIGHT } from '../selection-action'
import { ACTION_GAP, FRAME, SPY_OFFSET } from './markdown-editor.constants'
import type { EditorStateOptions, QuoteAnchor } from './markdown-editor.types'

/** A rule's severity dot, drawn before the line's text, `offset` px from the line's top left. */
function dot(color: string, size: number, radius: string, offset: number): Record<string, string> {
  return {
    content: '""',
    position: 'absolute',
    left: `${offset}px`,
    top: `${offset}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: radius,
    backgroundColor: color,
    boxSizing: 'border-box'
  }
}

/** How headings, rules, tags and diff words look, in the design's sizes and the hub's Fluent tokens. */
function editorTheme(): Extension {
  return EditorView.theme({
    '&': {
      color: tokens.colorNeutralForeground1,
      backgroundColor: 'transparent',
      fontSize: tokens.fontSizeBase300
    },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'inherit', lineHeight: '22px' },
    '.cm-content': {
      padding: 'var(--cm-pad-top, 32px) 48px 32px',
      caretColor: tokens.colorNeutralForeground1
    },
    // The space above a line is a transparent border, so a line's own background and frame stop at its text.
    '.cm-line': {
      position: 'relative',
      padding: 0,
      lineHeight: '22px',
      borderTop: 'var(--cm-gap, 0px) solid transparent',
      backgroundClip: 'padding-box'
    },
    '.cm-blank': { display: 'none' },
    '.cm-heading': { fontWeight: tokens.fontWeightSemibold },
    '.cm-heading-1': { fontSize: '24px', lineHeight: '32px' },
    '.cm-heading-2': {
      fontSize: '13px',
      lineHeight: '16px',
      letterSpacing: '.06em',
      color: tokens.colorNeutralForeground2
    },
    '.cm-heading-3': { fontSize: '16px', lineHeight: '22px' },
    '.cm-rule': { padding: '3px 8px 3px 26px', margin: '0 -8px', borderRadius: '4px' },
    '.cm-sev-red::before': dot('#c50f1f', 8, '50%', 10),
    '.cm-sev-amber::before': dot('#e9a100', 8, '50%', 10),
    '.cm-sev-none::before': dot('#605e5c', 6, '1px', 11),
    '.cm-rule-hint::before': { ...dot('transparent', 8, '50%', 10), border: '1px solid #8a8886' },
    '.cm-rule-hint': { backgroundColor: '#f5f9fd' },
    '.cm-rule-hint::after': FRAME,
    '.cm-active-line': {
      padding: '3px 8px',
      margin: '0 -8px',
      borderRadius: '4px',
      backgroundColor: '#f5f9fd'
    },
    '.cm-active-line::after': FRAME,
    // The raw line starts where the design puts it, with its mark; wrapped lines hang at the text column of the rule rows.
    '.cm-rule.cm-active-line': { padding: '3px 8px 3px 26px', textIndent: '-18px' },
    '.cm-heading.cm-active-line': { padding: '0 8px' },
    '.cm-raw-mark': { color: '#6b6967' },
    '.cm-hint': { marginLeft: '3px', color: '#605e5c', pointerEvents: 'none' },
    '.cm-del': { backgroundColor: '#fde7e9', color: '#a4262c', textDecoration: 'line-through' },
    '.cm-ins': { backgroundColor: '#e7f4e4', color: '#0e700e', textDecoration: 'none' },
    '.cm-del + .cm-ins': { marginLeft: '4px' },
    '.cm-changed': { borderRadius: '4px' },
    '.cm-changed-pi': { backgroundColor: '#f7f3fc' },
    '.cm-changed-analysis': { backgroundColor: '#e8f1fa' },
    '.cm-tag': {
      display: 'inline-block',
      marginLeft: '6px',
      padding: '0 6px',
      lineHeight: '18px',
      fontSize: '12px',
      fontWeight: tokens.fontWeightRegular,
      letterSpacing: 'normal',
      borderRadius: '4px',
      backgroundColor: '#ffffff',
      border: '1px solid'
    },
    '.cm-tag-pi': { color: '#5c2e91', borderColor: '#c6b1de' },
    '.cm-tag-analysis': { color: '#0f548c', borderColor: '#b4d6fa' }
  })
}

/** The source view: the Markdown as written, with line numbers and its marks in grey. */
function sourceExtensions(): Extension {
  // Every rule is scoped to `.cm-source`, which outweighs the live theme's rules for the same elements.
  return [
    lineNumbers(),
    sourcePreview(),
    EditorView.editorAttributes.of({ class: 'cm-source' }),
    EditorView.theme({
      '&.cm-source .cm-scroller': { lineHeight: '24px' },
      '&.cm-source .cm-content': { padding: '14px 18px' },
      '&.cm-source .cm-line': { lineHeight: '24px' },
      '&.cm-source .cm-gutters': {
        backgroundColor: '#faf9f8',
        color: '#6b6967',
        borderRight: '1px solid #edebe9',
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: '12px'
      },
      '&.cm-source .cm-lineNumbers .cm-gutterElement': {
        minWidth: '47px',
        padding: '0 10px 0 0',
        boxSizing: 'border-box'
      },
      '.cm-src-heading': { fontWeight: 700 },
      '.cm-src-mark': { color: '#6b6967' }
    })
  ]
}

/** What the mode toggle swaps in: the live preview, or the source view. */
export function modeExtension(mode: 'live' | 'source'): Extension {
  return mode === 'live' ? livePreview() : sourceExtensions()
}

/** The editor state: Markdown with undo, find and the theme, reporting the user's edits and every change of what is selected. */
export function createEditorState({ text, mode, label, report, selected }: EditorStateOptions): EditorState {
  return EditorState.create({
    doc: text,
    extensions: [
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      findBar(),
      markdown(),
      EditorView.lineWrapping,
      editorTheme(),
      EditorView.contentAttributes.of({ 'aria-label': label }),
      previewField,
      placeholderField,
      modeCompartment.of(modeExtension(mode)),
      readOnlyCompartment.of([]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !update.transactions.some((t) => t.annotation(fromProps)))
          report(update.state.doc.toString())
        if (update.selectionSet || update.geometryChanged || update.viewportChanged) selected(update.view)
      })
    ]
  })
}

/** Brings the editor to what the props say: the text (or the preview's), the read-only switch, the hint line. */
export function syncEditor(
  view: EditorView,
  text: string,
  preview: EditorPreview | undefined,
  placeholderLine: number | undefined
): void {
  const shown = preview?.text ?? text
  const current = view.state.doc.toString()
  view.dispatch({
    changes: current === shown ? [] : { from: 0, to: current.length, insert: shown },
    effects: [
      setPreview.of(preview ?? null),
      setPlaceholderLine.of(placeholderLine ?? null),
      readOnlyCompartment.reconfigure(
        preview ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : []
      )
    ],
    annotations: fromProps.of(true)
  })
}

/** Scrolls a zero-based line to the top of the editor. */
export function revealLine(view: EditorView, line: number): void {
  const at = view.state.doc.line(Math.min(line + 1, view.state.doc.lines))
  view.dispatch({ effects: EditorView.scrollIntoView(at.from, { y: 'start', yMargin: 12 }) })
}

/** The zero-based line at the top of what the editor shows. */
export function topLine(view: EditorView): number {
  const probe = view.scrollDOM.scrollTop - view.documentPadding.top + SPY_OFFSET
  return view.state.doc.lineAt(view.lineBlockAtHeight(Math.max(0, probe)).from).number - 1
}

/** The selected text, trimmed; in a preview, without the words the proposal removes, which are not part of the text it offers. */
function selectedText(state: EditorState, removed: EditorPreview['marks'] = []): string {
  const { from, to } = state.selection.main
  let text = ''
  let at = from
  for (const mark of removed.filter((m) => m.kind === 'removed' && m.to > from && m.from < to)) {
    text += state.sliceDoc(at, Math.max(at, mark.from))
    at = Math.max(at, mark.to)
  }
  return (text + state.sliceDoc(Math.min(at, to), to)).replace(/ {2,}/g, ' ').trim()
}

/** Where to offer "Ask Pi" for the current selection: above its end, or below it near the top. `undefined` when nothing is selected or the end is out of sight. */
export function quoteAnchor(
  view: EditorView,
  frame: DOMRect,
  removed: EditorPreview['marks'] = []
): QuoteAnchor | undefined {
  const text = selectedText(view.state, removed)
  if (text === '') return undefined
  let coords: { left: number; top: number; bottom: number } | null = null
  try {
    coords = view.coordsAtPos(view.state.selection.main.head)
  } catch {
    // No layout to measure: the action goes to the corner.
  }
  if (!coords) return { text, x: 8, y: 8 }
  if (coords.bottom < frame.top || coords.top > frame.bottom) return undefined
  const above = coords.top - frame.top - ACTION_GAP - ACTION_HEIGHT
  return {
    text,
    x: Math.max(8, coords.left - frame.left),
    y: above >= 4 ? above : coords.bottom - frame.top + ACTION_GAP
  }
}
