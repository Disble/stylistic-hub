import { useState } from 'react'
import type { RevealRequest } from '../markdown-editor'
import { spyTarget, type OutlineItem } from '../outline'
import type { SectionNav } from './use-section-nav.types'

/** Ties the section index to the editor: it marks the section at the top of the view, and picking one scrolls there. */
export function useSectionNav(outline: OutlineItem[]): SectionNav {
  const [reveal, setReveal] = useState<RevealRequest>()
  const [topLine, setTopLine] = useState(0)
  const select = (item: OutlineItem) => {
    setReveal((previous) => ({ line: item.line, nonce: (previous?.nonce ?? 0) + 1 }))
    setTopLine(item.line)
  }
  return { active: spyTarget(outline, topLine), reveal, setTopLine, select }
}
