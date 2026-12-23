// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeHub } from '../../fake-hub/fake-hub'
import { DatasetHeader } from './DatasetHeader'

afterEach(cleanup)

describe('DatasetHeader', () => {
  it('shows a breadcrumb that leads back, the title and a description in words', () => {
    window.hub = fakeHub()
    const onOpen = vi.fn()

    render(
      <DatasetHeader
        crumbs={[{ label: 'Datasets', onOpen }, { label: 'Here' }]}
        title="Title"
        description="What it is for."
      />
    )

    fireEvent.click(screen.getByRole('button', { name: 'Datasets' }))
    expect(onOpen).toHaveBeenCalledOnce()
    expect(screen.getByRole('heading', { name: 'Title' })).toBeTruthy()
    expect(screen.getByText('What it is for.')).toBeTruthy()
  })

  it('takes a description that holds more than text', () => {
    window.hub = fakeHub()

    render(<DatasetHeader crumbs={[]} title="Title" description={<b>Bold line</b>} />)

    expect(screen.getByText('Bold line').tagName).toBe('B')
  })
})
