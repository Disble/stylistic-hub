// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(cleanup)

/** A document with a stored profile. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del río',
  genre: 'narrativa-literaria',
  profile: { markdown: '# Perfil\n\n- No explicitar sujetos.\n', updatedAt: '2026-12-10T09:00:00.000Z' }
}

/** Sends `message` and returns the thread once Pi answered `summary` (the profile comes back unchanged). */
async function answered(summary: string, message = 'Explícame las reglas') {
  window.hub = fakeHub({
    profiles: {
      list: async () => [HOUSE],
      get: async () => HOUSE,
      propose: vi.fn(async (_id: string, markdown: string) => ({ markdown, summary }))
    }
  })
  render(<ProfilesScreen />)
  await screen.findByRole('textbox', { name: 'Profile' })
  fireEvent.change(screen.getByRole('textbox', { name: 'Message to Pi' }), { target: { value: message } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  await screen.findByRole('status', {}, { timeout: 100 }).catch(() => undefined)
  await waitFor(() => expect(screen.queryByText('Reading the profile')).toBeNull())
}

/** The panel where the conversation shows. */
function panel(): HTMLElement {
  return screen.getByRole('complementary', { name: 'Pi' })
}

describe('ProfilesScreen: Markdown in Pi replies', () => {
  it('renders bold, a list and a link as elements', async () => {
    await answered(
      'Found **one rule** to explain:\n\n- first\n- second\n\nSee [the guide](https://example.com/guide).'
    )

    const reply = panel()
    await waitFor(() => expect(within(reply).getByText('one rule').tagName).toBe('STRONG'))
    expect(within(reply).getByText('first').closest('ul')?.querySelectorAll('li')).toHaveLength(2)
    expect(within(reply).getByText('second').tagName).toBe('LI')
    const link = within(reply).getByRole('link', { name: 'the guide' })
    expect(link.getAttribute('href')).toBe('https://example.com/guide')
    expect(reply.textContent).not.toContain('**')
  })

  it('renders italics, inline code, a code block, a quote and a table', async () => {
    await answered(
      [
        'An *italic* word and `inline code`.',
        '',
        '```',
        'a code block',
        '```',
        '',
        '> a quote',
        '',
        '| Rule | State |',
        '| --- | --- |',
        '| Subjects | Kept |'
      ].join('\n')
    )

    const reply = panel()
    await waitFor(() => expect(within(reply).getByText('italic').tagName).toBe('EM'))
    expect(within(reply).getByText('inline code').tagName).toBe('CODE')
    expect(within(reply).getByText('a code block').closest('pre')).not.toBeNull()
    expect(within(reply).getByText('a quote').closest('blockquote')).not.toBeNull()
    expect(within(reply).getByRole('table')).toBeTruthy()
    expect(within(reply).getByRole('columnheader', { name: 'Rule' })).toBeTruthy()
    expect(within(reply).getByRole('cell', { name: 'Kept' })).toBeTruthy()
  })

  it('shows HTML from the model as text and renders none of it', async () => {
    await answered('Look: <script>alert(1)</script> and <img src="x" onerror="alert(2)"> done')

    const reply = panel()
    await waitFor(() => expect(reply.textContent).toContain('<script>alert(1)</script>'))
    expect(reply.textContent).toContain('<img src="x" onerror="alert(2)">')
    expect(reply.querySelector('script')).toBeNull()
    expect(reply.querySelector('img')).toBeNull()
  })

  it('opens links outside the hub window: a new context, nothing sent to the page, no opener', async () => {
    await answered('See [the guide](https://example.com/guide).')

    const link = await within(panel()).findByRole('link', { name: 'the guide' })

    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('does not turn a script link into a link', async () => {
    await answered('Do not [click](javascript:alert(1)) this.')

    const reply = panel()
    await waitFor(() => expect(reply.textContent).toContain('click'))
    expect(within(reply).queryByRole('link')).toBeNull()
  })

  it("keeps the writer's own messages as plain text with their line breaks", async () => {
    await answered('Done.', 'First line\n**not bold**\n- not a list')

    const bubble = within(panel()).getByText(/First line/)
    expect(bubble.textContent).toBe('First line\n**not bold**\n- not a list')
    expect(bubble.children).toHaveLength(0)
  })

  it('shows a reply with no Markdown as it was: one paragraph of text', async () => {
    await answered('I found nothing to change.')

    const reply = within(panel()).getByText('I found nothing to change.')
    expect(reply.tagName).toBe('P')
  })
})
