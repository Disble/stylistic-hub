// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProviderSummary } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { ProviderSection } from './ProviderSection'

afterEach(cleanup)

/** A signed-in provider. */
const ANTHROPIC: ProviderSummary = { id: 'anthropic', name: 'Anthropic', configured: true, authMethods: [] }

/** Shows the section over a hub with these providers and chosen model. */
function show(providers: ProviderSummary[], model?: { provider: string; id: string; name: string }) {
  window.hub = fakeHub({ provider: { list: async () => providers, getModel: async () => model } })
  const onOpen = vi.fn()
  render(<ProviderSection onOpen={onOpen} />)
  return onOpen
}

describe('ProviderSection', () => {
  it('shows the connected provider and model, and opens the provider screen to change it', async () => {
    const onOpen = show([ANTHROPIC], { provider: 'anthropic', id: 'm', name: 'Claude' })
    expect(await screen.findByText('Anthropic')).toBeTruthy()
    expect(screen.getByText('Claude')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change provider' }))
    expect(onOpen).toHaveBeenCalledWith('provider')
  })

  it('asks for a model when a provider is connected without one', async () => {
    show([ANTHROPIC])
    expect(await screen.findByText('No model chosen')).toBeTruthy()
  })

  it('asks to connect a provider when none is, and opens the provider screen', async () => {
    const onOpen = show([])
    expect(await screen.findByText('No provider connected')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Connect a provider' }))
    expect(onOpen).toHaveBeenCalledWith('provider')
  })
})
