import { Annotation, Compartment, StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView } from '@codemirror/view'
import { TagWidget } from '../editor-widgets/editor-widgets'
import type { EditorPreview } from './editor-state.types'

/** Holds the live or source view, swapped when the toggle changes. */
export const modeCompartment = new Compartment()
/** Holds the read-only switch, on while a preview shows. */
export const readOnlyCompartment = new Compartment()
/** Marks a transaction that comes from the props, so it is not reported back as an edit. */
export const fromProps = Annotation.define<boolean>()
/** Shows a preview, or clears it with `null`. */
export const setPreview = StateEffect.define<EditorPreview | null>()
/** Sets the line that shows the hint, or clears it with `null`. */
export const setPlaceholderLine = StateEffect.define<number | null>()

/** The preview's marks and tags as decorations, rebuilt whenever a preview is set. */
export const previewField = StateField.define<{
  preview: EditorPreview | null
  decorations: ReturnType<typeof Decoration.set>
}>({
  create: () => ({ preview: null, decorations: Decoration.none }),
  update(value, transaction) {
    const effect = transaction.effects.find((e) => e.is(setPreview))
    if (!effect) return value
    const preview = effect.value as EditorPreview | null
    if (!preview) return { preview: null, decorations: Decoration.none }
    const doc = transaction.state.doc
    const ranges = [
      ...preview.marks.map((mark) =>
        Decoration.mark({ class: mark.kind === 'added' ? 'cm-ins' : 'cm-del' }).range(mark.from, mark.to)
      ),
      ...preview.lines
        .filter((line) => line < doc.lines)
        .flatMap((line) => {
          const at = doc.line(line + 1)
          return [
            Decoration.line({ class: `cm-changed cm-changed-${preview.tone}` }).range(at.from),
            Decoration.widget({ widget: new TagWidget(preview.tag, preview.tone), side: 1 }).range(at.to)
          ]
        })
    ]
    return { preview, decorations: Decoration.set(ranges, true) }
  },
  provide: (field) => EditorView.decorations.from(field, (value) => value.decorations)
})

/** The line that shows the hint, if any. */
export const placeholderField = StateField.define<number | null>({
  create: () => null,
  update(value, transaction) {
    const effect = transaction.effects.find((e) => e.is(setPlaceholderLine))
    return effect ? (effect.value as number | null) : value
  }
})
