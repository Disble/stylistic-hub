import { CURRENT, MATCHES } from './use-find.constants'
import { FIND_ATTRIBUTE } from '../text-block/text-block.constants'

/** Every match of `query` in the text of the blocks under `root`, as ranges, ignoring case and in reading order. */
export function rangesOf(root: HTMLElement, query: string): Range[] {
  if (query === '') return []
  const needle = query.toLowerCase()
  const ranges: Range[] = []
  for (const block of root.querySelectorAll(`[${FIND_ATTRIBUTE}]`)) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = (node.textContent ?? '').toLowerCase()
      for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + needle.length)) {
        const range = document.createRange()
        range.setStart(node, at)
        range.setEnd(node, at + needle.length)
        ranges.push(range)
      }
    }
  }
  return ranges
}

/** Paints the matches, and the current one over them, with the CSS Custom Highlight API; a browser without it paints nothing. */
export function paint(ranges: Range[], current: Range | undefined): void {
  if (typeof CSS === 'undefined' || !CSS.highlights) return
  CSS.highlights.set(MATCHES, new Highlight(...ranges))
  if (current) {
    const highlight = new Highlight(current)
    // Over the other matches, whatever the order the two were set in.
    highlight.priority = 1
    CSS.highlights.set(CURRENT, highlight)
  } else CSS.highlights.delete(CURRENT)
}

/** Takes both highlights off the page. */
export function unpaint(): void {
  if (typeof CSS === 'undefined' || !CSS.highlights) return
  CSS.highlights.delete(MATCHES)
  CSS.highlights.delete(CURRENT)
}

/** The nearest ancestor of `node` that scrolls on its own, or the page. */
function scroller(node: Element): Element {
  for (let at = node.parentElement; at; at = at.parentElement) {
    const { overflowY } = getComputedStyle(at)
    if ((overflowY === 'auto' || overflowY === 'scroll') && at.scrollHeight > at.clientHeight) return at
  }
  return document.scrollingElement ?? document.documentElement
}

/** Scrolls the page so the match sits in the middle of what is seen. */
export function reveal(range: Range): void {
  const anchor = range.startContainer.parentElement
  if (!anchor) return
  const area = scroller(anchor)
  const seen =
    area === document.scrollingElement ? { top: 0, height: window.innerHeight } : area.getBoundingClientRect()
  const { top, height } = range.getBoundingClientRect()
  area.scrollBy({ top: top - seen.top - (seen.height - height) / 2, behavior: 'instant' })
}

/** Whether a key press is the one that opens a find box: Ctrl+F, or Cmd+F. */
export function isFindKey(event: KeyboardEvent): boolean {
  return (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'f'
}
