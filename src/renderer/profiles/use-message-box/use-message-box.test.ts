// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMessageBox } from './use-message-box'

describe('useMessageBox', () => {
  it('puts a transcript at the end of the draft when no box is mounted to ask for a caret', () => {
    const { result } = renderHook(() => useMessageBox(false))
    act(() => result.current.setDraft('Make it short'))

    act(() => result.current.insertTranscript('please'))

    expect(result.current.draft).toBe('Make it short please')
  })

  it('focuses the box when a quote arrives, and not otherwise', () => {
    const focus = { calls: 0 }
    const box = document.createElement('textarea')
    box.focus = () => {
      focus.calls += 1
    }
    const { result, rerender } = renderHook(({ quote }) => useMessageBox(quote), {
      initialProps: { quote: false }
    })
    ;(result.current.box as { current: HTMLTextAreaElement | null }).current = box

    rerender({ quote: false })
    expect(focus.calls).toBe(0)
    rerender({ quote: true })
    expect(focus.calls).toBe(1)
  })
})
