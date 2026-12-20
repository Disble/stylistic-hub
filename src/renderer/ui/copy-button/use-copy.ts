import { useEffect, useRef, useState } from 'react'
import { COPIED_FOR_MS } from './copy-button.constants'

/** Copies `text` to the clipboard and reports `copied` for a moment; a clipboard that refuses leaves it as it was. */
export function useCopy(text: string) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), COPIED_FOR_MS)
      },
      () => undefined
    )

  return { copied, copy }
}
