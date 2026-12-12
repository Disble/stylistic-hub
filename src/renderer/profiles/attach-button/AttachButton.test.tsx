// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AttachButton } from './AttachButton'

afterEach(cleanup)

describe('AttachButton', () => {
  it('opens the file chooser when pictures can be attached', () => {
    const open = vi.spyOn(HTMLInputElement.prototype, 'click')
    render(<AttachButton access={{ allowed: true, reason: '' }} disabled={false} onFiles={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Attach images' }))

    expect(open).toHaveBeenCalledOnce()
    open.mockRestore()
  })

  it('hands over the chosen files and lets the same file be chosen again', () => {
    const onFiles = vi.fn()
    render(<AttachButton access={{ allowed: true, reason: '' }} disabled={undefined} onFiles={onFiles} />)
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    const input = screen.getByLabelText('Choose images') as HTMLInputElement

    fireEvent.change(input, { target: { files: [file] } })

    expect(onFiles).toHaveBeenCalledWith([file])
    expect(input.value).toBe('')
  })

  it('says why it is off, to the eye and to a screen reader', () => {
    render(
      <AttachButton
        access={{ allowed: false, reason: 'No images here.' }}
        disabled={false}
        onFiles={vi.fn()}
      />
    )

    const button = screen.getByRole('button', { name: 'Attach images' })

    expect(button.getAttribute('title')).toBe('No images here.')
    expect(button.getAttribute('aria-describedby')).toBe(screen.getByText('No images here.').id)
  })
})
