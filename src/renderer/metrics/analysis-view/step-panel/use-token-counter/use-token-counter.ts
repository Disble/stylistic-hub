import { useEffect, useState } from 'react'
import type { TokenCounter } from './use-token-counter.types'

/**
 * Loads the Claude tokenizer, whose encoding weighs megabytes, as a chunk of its own when it is first asked for.
 * The Claude encoding stands for every provider: the figure is an estimate, as the screen says.
 */
export function loadTokenCounter(): Promise<TokenCounter> {
  return Promise.all([import('ai-tokenizer'), import('ai-tokenizer/encoding/claude')]).then(
    ([{ Tokenizer }, claude]) => {
      const tokenizer = new Tokenizer(claude)
      return (text) => tokenizer.count(text)
    }
  )
}

/** The token counter once the tokenizer has loaded, and nothing until then (or if it cannot load). */
export function useTokenCounter(): TokenCounter | undefined {
  const [counter, setCounter] = useState<TokenCounter>()
  useEffect(() => {
    let live = true
    loadTokenCounter().then(
      (loaded) => live && setCounter(() => loaded),
      () => undefined
    )
    return () => {
      live = false
    }
  }, [])
  return counter
}
