// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LibraryComponent, ModelSummary, ProviderSummary } from '../../../shared/bridge'
import { WORD_MODULE_ID } from '../../hub-state'
import { fakeHub, RUNNING } from '../../fake-hub'
import { OBSIDIAN_MODULE_ID } from '../../library/library-card/library-card.constants'
import { HomeScreen } from './HomeScreen'

afterEach(cleanup)

/** A signed-in subscription provider. */
const CHATGPT: ProviderSummary = { id: 'openai-codex', name: 'ChatGPT', configured: true, authMethods: [] }
/** The model chosen for corrections. */
const SOL: ModelSummary = { provider: 'openai-codex', id: 'gpt-5.6-sol', name: 'GPT-5.6 Sol' }
/** Word with the certificate trusted and the add-in registered. */
const WORD_READY = { available: true, caTrusted: true, addinRegistered: true, version: '1.0.0.0' }

/** The Word module as the Library lists it: the id always comes from WORD_MODULE_ID, which the
 * catalog-fixture pin in word-integration.test.ts ties to catalog/catalog.source.json, so a wrong id
 * cannot hide behind a repeated literal. */
function wordModule(extra: Partial<LibraryComponent> = {}): LibraryComponent {
  return {
    id: WORD_MODULE_ID,
    kind: 'module',
    installed: null,
    requested: false,
    channel: 'stable',
    available: '2.0.0',
    offers: { stable: '2.0.0', beta: '2.0.0' },
    history: [],
    ...extra
  }
}

/** The module for a Word older than the add-in supports. */
const LEGACY_ID = 'stylistic-word-addin-legacy'
/** Word with nothing downloaded. */
const NO_WORD = { available: false, caTrusted: false, addinRegistered: false }

/** A library whose catalog check succeeded and lists the Word module. */
function libraryWith(module: LibraryComponent) {
  return { firstRun: false, catalog: true, components: [module] }
}

describe('HomeScreen', () => {
  it('lists the setup steps with what is already done', async () => {
    window.hub = fakeHub({ provider: { list: async () => [CHATGPT], getModel: async () => SOL } })
    render(<HomeScreen onOpen={() => undefined} />)

    expect(await screen.findByText('2 of 4 done')).toBeTruthy()
    expect(screen.getByRole('listitem', { name: 'Local server running · done' })).toBeTruthy()
    expect(screen.getByRole('listitem', { name: 'AI provider connected · GPT-5.6 Sol · done' })).toBeTruthy()
    expect(screen.getByRole('listitem', { name: 'Stylistic added to Word · to do' })).toBeTruthy()
  })

  it('offers the first step that is not done, and opens its screen', async () => {
    const onOpen = vi.fn()
    window.hub = fakeHub()
    render(<HomeScreen onOpen={onOpen} />)

    const next = await screen.findByRole('region', { name: 'Next step' })
    expect(within(next).getByRole('heading', { name: 'Connect an AI provider' })).toBeTruthy()
    fireEvent.click(within(next).getByRole('button', { name: 'Connect a provider' }))

    expect(onOpen).toHaveBeenCalledWith('provider')
  })

  it('counts a signed-in provider without a chosen model as not done', async () => {
    window.hub = fakeHub({ provider: { list: async () => [CHATGPT], getModel: async () => undefined } })
    render(<HomeScreen onOpen={() => undefined} />)

    const next = await screen.findByRole('region', { name: 'Next step' })
    expect(await within(next).findByRole('heading', { name: 'Choose a model for corrections' })).toBeTruthy()
    expect(screen.getByRole('listitem', { name: 'AI provider connected · to do' })).toBeTruthy()
  })

  it('asks to sign in again when the sign-in of the chosen model provider expired', async () => {
    const onOpen = vi.fn()
    const expired = { ...CHATGPT, authError: 'OAuth refresh failed for openai-codex' }
    window.hub = fakeHub({ provider: { list: async () => [expired], getModel: async () => SOL } })
    render(<HomeScreen onOpen={onOpen} />)

    const next = await screen.findByRole('region', { name: 'Next step' })
    expect(await within(next).findByRole('heading', { name: 'Sign in to ChatGPT again' })).toBeTruthy()
    expect(screen.getByRole('listitem', { name: 'AI provider connected · to do' })).toBeTruthy()
    fireEvent.click(within(next).getByRole('button', { name: 'Sign in again' }))

    expect(onOpen).toHaveBeenCalledWith('provider')
  })

  it('offers to add Stylistic to Word once the provider is ready', async () => {
    const onOpen = vi.fn()
    window.hub = fakeHub({ provider: { list: async () => [CHATGPT], getModel: async () => SOL } })
    render(<HomeScreen onOpen={onOpen} />)

    const next = await screen.findByRole('region', { name: 'Next step' })
    expect(await within(next).findByRole('heading', { name: 'Add Stylistic to Word' })).toBeTruthy()
    fireEvent.click(within(next).getByRole('button', { name: 'Add to Word' }))

    expect(onOpen).toHaveBeenCalledWith('word')
  })

  it('says Stylistic is ready in Word when every step is done', async () => {
    window.hub = fakeHub({
      provider: { list: async () => [CHATGPT], getModel: async () => SOL },
      word: { status: async () => WORD_READY }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    expect(await screen.findByText('3 of 4 done')).toBeTruthy()
    const next = screen.getByRole('region', { name: 'Next step' })
    expect(within(next).getByRole('heading', { name: 'Stylistic is ready in Word' })).toBeTruthy()
    expect(within(next).queryByRole('button')).toBeNull()
  })

  it('shows each component with its own version and opens its screen', async () => {
    const onOpen = vi.fn()
    window.hub = fakeHub()
    render(<HomeScreen onOpen={onOpen} />)

    const word = await screen.findByRole('article', { name: 'Word add-in' })
    const server = screen.getByRole('article', { name: 'Local server' })
    expect(word.textContent).toContain('1.0.0.0')
    expect(word.textContent).toContain('Not added')
    expect(server.textContent).toContain('0.0.1')
    expect(server.textContent).toContain('https://localhost:41730')
    expect(server.textContent).toContain('Running')

    fireEvent.click(within(word).getByRole('button', { name: 'Add to Word' }))
    fireEvent.click(within(server).getByRole('button', { name: 'Manage server' }))

    expect(onOpen.mock.calls).toEqual([['word'], ['server']])
  })

  it('shows a card for every other module on this computer and opens where it is managed', async () => {
    const onOpen = vi.fn()
    const components = [
      wordModule({ installed: '2.0.0' }),
      wordModule({ id: LEGACY_ID, worksWith: 'Word before 2024', installed: '0.3.0' }),
      wordModule({ id: OBSIDIAN_MODULE_ID, installed: '0.1.0', available: '0.1.0' }),
      wordModule({ id: 'glossary', requested: true })
    ]
    window.hub = fakeHub({
      library: { list: async () => ({ firstRun: false, catalog: true, components }) }
    })
    render(<HomeScreen onOpen={onOpen} />)

    const obsidian = await screen.findByRole('article', { name: 'Stylistic for Obsidian' })
    expect(obsidian.textContent).toContain('0.1.0')
    expect(obsidian.textContent).toContain('Up to date')
    const glossary = screen.getByRole('article', { name: 'glossary' })
    expect(glossary.textContent).toContain('Install requested')
    // The Word card stands for every Word module.
    expect(screen.getAllByRole('article').map((card) => card.getAttribute('aria-label'))).toEqual([
      'Word add-in',
      'Stylistic for Obsidian',
      'glossary',
      'Local server'
    ])

    fireEvent.click(within(obsidian).getByRole('button', { name: 'Manage Obsidian' }))
    fireEvent.click(within(glossary).getByRole('button', { name: 'Open Library' }))

    expect(onOpen.mock.calls).toEqual([['obsidian'], ['library']])
  })

  it.each([
    ['installed', { installed: '0.3.0' }],
    ['requested', { requested: true }]
  ])('shows no card of its own for the older Word module %s without a catalog', async (_state, extra) => {
    const components = [
      wordModule({ id: LEGACY_ID, available: null, offers: { stable: null, beta: null }, ...extra }),
      wordModule({ id: OBSIDIAN_MODULE_ID, installed: '0.1.0' })
    ]
    window.hub = fakeHub({
      library: { list: async () => ({ firstRun: false, catalog: false, components }) }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    await screen.findByRole('article', { name: 'Stylistic for Obsidian' })
    expect(screen.getAllByRole('article').map((card) => card.getAttribute('aria-label'))).toEqual([
      'Word add-in',
      'Stylistic for Obsidian',
      'Local server'
    ])
  })

  it('adds and removes a module card as the module is installed and uninstalled', async () => {
    const listeners: (() => void)[] = []
    const obsidian = { value: wordModule({ id: OBSIDIAN_MODULE_ID }) }
    window.hub = fakeHub({
      library: {
        list: async () => libraryWith(obsidian.value),
        onChecked: (listener: () => void) => {
          listeners.push(listener)
          return () => undefined
        }
      }
    })
    render(<HomeScreen onOpen={() => undefined} />)
    const checked = () => act(async () => listeners.forEach((listener) => listener()))
    const card = () => screen.queryByRole('article', { name: 'Stylistic for Obsidian' })
    await checked()
    expect(card()).toBeNull()

    obsidian.value = wordModule({ id: OBSIDIAN_MODULE_ID, installed: '0.1.0' })
    await checked()
    expect(card()).toBeTruthy()

    obsidian.value = wordModule({ id: OBSIDIAN_MODULE_ID })
    await checked()
    expect(card()).toBeNull()
  })

  it('shows Word as added once the certificate is trusted and the add-in registered', async () => {
    window.hub = fakeHub({ word: { status: async () => WORD_READY } })
    render(<HomeScreen onOpen={() => undefined} />)

    const word = await screen.findByRole('article', { name: 'Word add-in' })
    expect(await within(word).findByRole('button', { name: 'Manage Word' })).toBeTruthy()
    expect(word.textContent).toContain('Added')
  })

  it('shows the server state in the header', async () => {
    window.hub = fakeHub()
    render(<HomeScreen onOpen={() => undefined} />)

    expect(await screen.findByText('Server running · localhost:41730')).toBeTruthy()
  })

  it.each([
    ['starting', 'The local server is starting', 'This takes a few seconds.'],
    [
      'restarting',
      'The local server stopped',
      'The hub is starting it again. If it keeps stopping, the Server screen says why.'
    ]
  ] as const)('says what the server is doing while it is %s', async (state, title, body) => {
    window.hub = fakeHub({ server: { status: async () => ({ ...RUNNING, state }) } })
    render(<HomeScreen onOpen={() => undefined} />)

    const next = await screen.findByRole('region', { name: 'Next step' })
    expect(within(next).getByRole('heading', { name: title })).toBeTruthy()
    expect(next.textContent).toContain(body)
    expect(within(next).getByRole('button', { name: 'Open Server' })).toBeTruthy()
  })

  it('installs Stylistic for Word from the Home card through the Library, never automatically', async () => {
    const install = vi.fn(async () => undefined)
    window.hub = fakeHub({ library: { list: async () => libraryWith(wordModule()), install } })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(card.textContent).toContain('2.0.0')
    expect(install).not.toHaveBeenCalled()
    fireEvent.click(within(card).getByRole('button', { name: 'Install Stylistic for Word' }))

    await waitFor(() => expect(install).toHaveBeenCalledWith(WORD_MODULE_ID))
  })

  it('installs the module the Word status names, not the normal one', async () => {
    const install = vi.fn(async () => undefined)
    window.hub = fakeHub({
      word: { status: async () => ({ ...NO_WORD, moduleId: LEGACY_ID }) },
      library: { list: async () => libraryWith(wordModule({ id: LEGACY_ID })), install }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    fireEvent.click(within(card).getByRole('button', { name: 'Install Stylistic for Word' }))

    await waitFor(() => expect(install).toHaveBeenCalledWith(LEGACY_ID))
  })

  /** An old Word with only the first add-in installed: the hub says the one installed here does not fit. */
  const MISFIT = { ...NO_WORD, moduleId: LEGACY_ID, misfit: WORD_MODULE_ID }
  const SWITCH_SENTENCE = 'The add-in installed here does not work with this Word.'

  it('offers one button to switch to the add-in for this Word, and switches through the Library', async () => {
    const calls: string[] = []
    window.hub = fakeHub({
      word: { status: async () => MISFIT },
      library: {
        list: async () => libraryWith(wordModule({ id: LEGACY_ID })),
        install: async (id) => void calls.push(`install ${id}`),
        uninstall: async (id) => void calls.push(`uninstall ${id}`)
      }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(await within(card).findByText(SWITCH_SENTENCE)).toBeTruthy()
    expect(within(card).queryByRole('button', { name: 'Install Stylistic for Word' })).toBeNull()
    fireEvent.click(within(card).getByRole('button', { name: 'Switch to the add-in for this Word' }))

    await waitFor(() => expect(calls).toEqual([`install ${LEGACY_ID}`, `uninstall ${WORD_MODULE_ID}`]))
  })

  it('says the add-in does not fit, without a button, when the catalog does not offer the other one', async () => {
    window.hub = fakeHub({
      word: { status: async () => MISFIT },
      library: { list: async () => libraryWith(wordModule({ id: LEGACY_ID, available: null })) }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(await within(card).findByText(SWITCH_SENTENCE)).toBeTruthy()
    expect(within(card).queryByRole('button', { name: 'Switch to the add-in for this Word' })).toBeNull()
  })

  it('shows no switch when no add-in that does not fit is installed', async () => {
    window.hub = fakeHub({
      word: { status: async () => ({ ...NO_WORD, moduleId: LEGACY_ID }) },
      library: { list: async () => libraryWith(wordModule({ id: LEGACY_ID })) }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(await within(card).findByRole('button', { name: 'Install Stylistic for Word' })).toBeTruthy()
    expect(within(card).queryByText(SWITCH_SENTENCE)).toBeNull()
  })

  it('says on the Word card which Word the add-in works with', async () => {
    window.hub = fakeHub({
      word: {
        status: async () => ({ ...NO_WORD, moduleId: LEGACY_ID, worksWith: 'Word before 2024' })
      }
    })
    const { unmount } = render(<HomeScreen onOpen={() => undefined} />)
    const card = await screen.findByRole('article', { name: 'Word add-in' })
    await waitFor(() => expect(card.textContent).toContain('Word before 2024, on Windows'))
    unmount()

    window.hub = fakeHub({})
    render(<HomeScreen onOpen={() => undefined} />)
    const plain = await screen.findByRole('article', { name: 'Word add-in' })
    expect(plain.textContent).toContain('Word 2024 or later, and Microsoft 365, on Windows')
  })

  it('shows the pending download once the Word module is requested', async () => {
    const install = vi.fn(async () => undefined)
    window.hub = fakeHub({
      library: { list: async () => libraryWith(wordModule({ requested: true })), install }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(card.textContent).toContain('Install requested')
    expect(within(card).queryByRole('button', { name: 'Install Stylistic for Word' })).toBeNull()
    expect(install).not.toHaveBeenCalled()
  })

  it('shows the installed download version on the Home card', async () => {
    window.hub = fakeHub({ library: { list: async () => libraryWith(wordModule({ installed: '2.0.0' })) } })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(card.textContent).toContain('2.0.0')
    expect(within(card).getByRole('button', { name: 'Add to Word' })).toBeTruthy()
  })

  it('shows why the Word download failed', async () => {
    window.hub = fakeHub({
      library: {
        list: async () => libraryWith(wordModule()),
        install: async () => Promise.reject(new Error(`${WORD_MODULE_ID} was refused`))
      }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    fireEvent.click(within(card).getByRole('button', { name: 'Install Stylistic for Word' }))

    expect(await within(card).findByText(`${WORD_MODULE_ID} was refused`)).toBeTruthy()
  })

  it('omits Install when the catalog lists no Word module', async () => {
    const install = vi.fn(async () => undefined)
    window.hub = fakeHub({
      library: { list: async () => ({ firstRun: false, catalog: true, components: [] }), install }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(card.textContent).toContain('Not offered')
    expect(within(card).queryByRole('button', { name: 'Install Stylistic for Word' })).toBeNull()
    expect(install).not.toHaveBeenCalled()
  })

  it('omits Install when the Word module has no offer', async () => {
    const install = vi.fn(async () => undefined)
    window.hub = fakeHub({
      library: { list: async () => libraryWith(wordModule({ available: null })), install }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    const card = await screen.findByRole('article', { name: 'Word add-in' })
    expect(card.textContent).toContain('Not offered')
    expect(within(card).queryByRole('button', { name: 'Install Stylistic for Word' })).toBeNull()
    expect(install).not.toHaveBeenCalled()
  })

  it('shows Stylistic ready once a catalog check completes while mounted', async () => {
    const listeners: (() => void)[] = []
    const wordCurrent = { value: { available: true, caTrusted: false, addinRegistered: false } }
    window.hub = fakeHub({
      provider: { list: async () => [CHATGPT], getModel: async () => SOL },
      word: { status: async () => wordCurrent.value },
      library: {
        list: async () => libraryWith(wordModule({ installed: '2.0.0' })),
        onChecked: (listener: () => void) => {
          listeners.push(listener)
          return () => undefined
        }
      }
    })
    render(<HomeScreen onOpen={() => undefined} />)

    expect(await screen.findByText('2 of 4 done')).toBeTruthy()
    wordCurrent.value = { ...WORD_READY }
    act(() => {
      for (const listener of listeners) listener()
    })

    expect(await screen.findByText('3 of 4 done')).toBeTruthy()
  })
})
