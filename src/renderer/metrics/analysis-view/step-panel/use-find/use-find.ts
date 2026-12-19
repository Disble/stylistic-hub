import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { isFindKey, paint, rangesOf, reveal, unpaint } from './use-find.helpers'
import type { Find } from './use-find.types'

/**
 * Ctrl+F for the text blocks under `content`: it opens a find box, marks every match in the text of the open tab
 * with the page's highlights and moves between them. The matches follow the text when the tab, the step or the
 * format of a block changes.
 */
export function useFind(content: RefObject<HTMLElement | null>): Find {
  const field = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState<{ query: string; at: number; ranges: Range[] }>({
    query: '',
    at: 0,
    ranges: []
  })
  const [asked, setAsked] = useState(0)
  const { query, at, ranges } = search

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!isFindKey(event)) return
      event.preventDefault()
      setOpen(true)
      setAsked((count) => count + 1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (asked === 0) return
    field.current?.focus()
    field.current?.select()
  }, [asked])

  // The matches follow the text when the tab, the step or the format of a block changes it.
  useEffect(() => {
    const root = content.current
    if (!root) return
    const watch = new MutationObserver(() =>
      setSearch((before) =>
        before.query === '' ? before : { ...before, ranges: rangesOf(root, before.query) }
      )
    )
    watch.observe(root, { childList: true, subtree: true, characterData: true })
    return () => watch.disconnect()
  }, [content])

  const current = ranges.length === 0 ? -1 : Math.min(at, ranges.length - 1)
  useEffect(() => {
    if (!open) return unpaint()
    paint(ranges, ranges[current])
    const match = ranges[current]
    if (match) reveal(match)
  }, [open, ranges, current])
  useEffect(() => unpaint, [])

  const setQuery = (next: string) =>
    setSearch({ query: next, at: 0, ranges: content.current ? rangesOf(content.current, next) : [] })
  const step = (direction: 1 | -1) => {
    if (ranges.length > 0)
      setSearch((before) => ({ ...before, at: (current + direction + ranges.length) % ranges.length }))
  }
  const close = () => {
    setOpen(false)
    setQuery('')
  }

  return { open, query, total: ranges.length, current: current + 1, setQuery, step, close, field }
}
