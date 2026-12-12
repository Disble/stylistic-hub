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
import { livePreview } from '../live-preview/live-preview'

/** How headings, rules, tags and diff words look, in the hub's Fluent tokens. */
function editorTheme(): Extension {
  const line = { padding: '3px 8px', lineHeight: '22px' }
  return EditorView.theme({
    '&': {
      color: tokens.colorNeutralForeground1,
      backgroundColor: 'transparent',
      fontSize: tokens.fontSizeBase300
    },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: tokens.fontFamilyBase, lineHeight: '22px' },
    '.cm-content': { padding: '24px 32px', caretColor: tokens.colorNeutralForeground1 },
    '.cm-line': line,
    '.cm-heading': { fontWeight: tokens.fontWeightSemibold },
    '.cm-heading-1': { fontSize: '24px', lineHeight: '32px', paddingTop: '4px' },
    '.cm-heading-2': {
      fontSize: tokens.fontSizeBase200,
      letterSpacing: '.06em',
      color: tokens.colorNeutralForeground2,
      paddingTop: '14px'
    },
    '.cm-heading-3': { fontSize: tokens.fontSizeBase400, lineHeight: '22px', paddingTop: '10px' },
    '.cm-bullet': { display: 'inline-block', width: '1.4em', color: tokens.colorNeutralForeground2 },
    '.cm-hint': { color: tokens.colorNeutralForeground2, pointerEvents: 'none' },
    '.cm-del': {
      backgroundColor: tokens.colorPaletteRedBackground1,
      color: tokens.colorPaletteRedForeground1,
      textDecoration: 'line-through'
    },
    '.cm-ins': {
      backgroundColor: tokens.colorPaletteGreenBackground1,
      color: tokens.colorPaletteGreenForeground1,
      textDecoration: 'none',
      padding: '0 2px'
    },
    '.cm-changed-pi': { backgroundColor: tokens.colorPalettePurpleBackground2 },
    '.cm-changed-analysis': { backgroundColor: tokens.colorBrandBackground2 },
    '.cm-tag': {
      display: 'inline-block',
      marginLeft: '8px',
      padding: '0 6px',
      lineHeight: '18px',
      fontSize: tokens.fontSizeBase200,
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorNeutralBackground1,
      border: '1px solid currentColor'
    },
    '.cm-tag-pi': { color: tokens.colorPalettePurpleForeground2 },
    '.cm-tag-analysis': { color: tokens.colorBrandForeground1 }
  })
}

/** The source view: monospace text with line numbers. */
function sourceExtensions(): Extension {
  return [
    lineNumbers(),
    EditorView.theme({
      '.cm-scroller': {
        fontFamily: tokens.fontFamilyMonospace,
        fontSize: tokens.fontSizeBase200,
        lineHeight: '24px'
      },
      '.cm-gutters': {
        backgroundColor: tokens.colorNeutralBackground2,
        color: tokens.colorNeutralForeground2,
        border: 'none'
      },
      '.cm-line': { lineHeight: '24px' }
    })
  ]
}

/** What the mode toggle swaps in: the live preview, or the source view. */
export function modeExtension(mode: 'live' | 'source'): Extension {
  return mode === 'live' ? livePreview() : sourceExtensions()
}

/** The editor state: Markdown with undo, the theme, and `report` called with the text after each edit the user makes. */
export function createEditorState(
  text: string,
  mode: 'live' | 'source',
  label: string,
  report: (text: string) => void
): EditorState {
  return EditorState.create({
    doc: text,
    extensions: [
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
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
