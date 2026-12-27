import { useCallback, useMemo, useRef, useState } from 'react'
import { MAX_IMAGES, PROBLEMS, prepareImage, type PiImage } from '../image-prepare'
import type { ImageAccess, ImageDraft } from './use-image-draft.types'

/**
 * The pictures the writer is attaching to the next message: each is resized as it is added, at most
 * `MAX_IMAGES` of them, and every one that cannot go is explained instead of silently dropped.
 */
export function useImageDraft(access: ImageAccess): ImageDraft {
  const [entries, setEntries] = useState<{ order: number; image: PiImage }[]>([])
  const [preparing, setPreparing] = useState(0)
  const [problem, setProblem] = useState<string>()
  /** The pictures taken so far, including those still being resized, so two attaches never pass the limit together. */
  const taken = useRef(0)
  /** Hands out each picture its place in the order they were chosen, as they finish resizing in any order. */
  const chosen = useRef(0)

  const add = useCallback(
    (files: File[]) => {
      if (!access.allowed) return setProblem(access.reason)
      const room = Math.max(0, MAX_IMAGES - taken.current)
      const accepted = files.slice(0, room)
      setProblem(files.length > room ? PROBLEMS.tooMany : undefined)
      taken.current += accepted.length
      setPreparing((n) => n + accepted.length)
      for (const file of accepted) {
        const order = chosen.current++
        void prepareImage(file).then((result) => {
          setPreparing((n) => n - 1)
          if (result.ok)
            return setEntries((now) =>
              [...now, { order, image: result.image }].sort((a, b) => a.order - b.order)
            )
          taken.current -= 1
          setProblem(result.problem)
        })
      }
    },
    [access]
  )

  const remove = useCallback((id: string) => {
    taken.current -= 1
    setProblem(undefined)
    setEntries((now) => now.filter(({ image }) => image.id !== id))
  }, [])

  const clear = useCallback(() => {
    taken.current = 0
    setProblem(undefined)
    setEntries([])
  }, [])

  const images = useMemo(() => entries.map(({ image }) => image), [entries])

  const restore = useCallback((sent: PiImage[]) => {
    taken.current = sent.length
    chosen.current = sent.length
    setEntries(sent.map((image, order) => ({ image, order })))
  }, [])

  return { images, preparing, problem, add, remove, clear, restore }
}
