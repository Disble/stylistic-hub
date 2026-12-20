// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopyButton } from './CopyButton'

/** What the clipboard was given. */
let written: string[]

beforeEach(() => {
  written = []
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Gives the page a clipboard that takes the text, or refuses it. */
function clipboard(refuse = false) {
  vi.stubGlobal('navigator', {
    clipboard: {
      writeText: (text: string) =>
        refuse ? Promise.reject(new Error('denied')) : (written.push(text), Promise.resolve())
    }
  })
}

describe('CopyButton', () => {
  it('copies its text, says Copied for a moment and goes back to Copy', async () => {
    clipboard()
    render(<CopyButton text="https://localhost:41730/api/v1/observability/mcp" />)

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })))

    expect(written).toEqual(['https://localhost:41730/api/v1/observability/mcp'])
    expect(screen.getByRole('button', { name: 'Copied' })).toBeTruthy()
    await act(async () => void vi.advanceTimersByTime(2000))
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })

  it('keeps saying Copy when the clipboard refuses', async () => {
    clipboard(true)
    render(<CopyButton text="x" />)

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copy' })))

    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  })
})
