import { WidgetType } from '@codemirror/view'

/** A small label at the end of a line the editor marks, such as "Pi" or "Changed by the analysis". */
export class TagWidget extends WidgetType {
  /** Builds a tag with `label`, coloured by `tone`. */
  constructor(
    private readonly label: string,
    private readonly tone: 'pi' | 'analysis'
  ) {
    super()
  }

  /** Same label and tone: the editor keeps the existing element. */
  override eq(other: TagWidget): boolean {
    return other.label === this.label && other.tone === this.tone
  }

  /** The tag element. */
  toDOM(): HTMLElement {
    const tag = document.createElement('span')
    tag.className = `cm-tag cm-tag-${this.tone}`
    tag.textContent = this.label
    return tag
  }
}

/** A bullet drawn in place of a list item's `-` while the line is not being edited. */
export class BulletWidget extends WidgetType {
  /** Never differs: every bullet is the same. */
  override eq(): boolean {
    return true
  }

  /** The bullet element. */
  toDOM(): HTMLElement {
    const bullet = document.createElement('span')
    bullet.className = 'cm-bullet'
    bullet.textContent = '•'
    return bullet
  }
}

/** Grey hint text shown on an empty line until something is typed there. */
export class PlaceholderWidget extends WidgetType {
  /** Builds a hint showing `text`. */
  constructor(private readonly text: string) {
    super()
  }

  /** Same text: the editor keeps the existing element. */
  override eq(other: PlaceholderWidget): boolean {
    return other.text === this.text
  }

  /** The hint element; it never takes the pointer, so clicking it edits the line. */
  toDOM(): HTMLElement {
    const hint = document.createElement('span')
    hint.className = 'cm-hint'
    hint.textContent = this.text
    return hint
  }

  /** The hint does not take events. */
  override ignoreEvent(): boolean {
    return true
  }
}
