// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Library, LibraryComponent, ObsidianVault } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { WORD_MODULE_ID } from '../../hub-state'
import { LibraryScreen } from '../LibraryScreen/LibraryScreen'

afterEach(cleanup)

/** The Obsidian module's catalog id. */
const OBSIDIAN_ID = 'stylistic-obsidian'
/** A vault Stylistic is not added to. */
const NOVEL: ObsidianVault = { path: 'C:\\Users\\Ana\\Documents\\Novel', installed: false }
/** A vault Stylistic is added to. */
const STORIES: ObsidianVault = { path: 'C:\\Users\\Ana\\Documents\\Short stories', installed: true }
/** A vault Stylistic was added to whose folder no longer exists. */
const GONE: ObsidianVault = { path: 'D:\\Writing\\Old drafts', installed: true, missing: true }
/** The line shown when adding fails. */
const ADD_FAILED = 'Stylistic could not be added to this vault. Its Obsidian settings could not be read.'

/** A module card: installed at `installed`, or not installed. */
function card(id: string, installed: string | null): LibraryComponent {
  return {
    id,
    kind: 'module',
    installed,
    requested: false,
    channel: 'stable',
    available: '0.1.0',
    offers: { stable: '0.1.0', beta: '0.1.0' },
    history: []
  }
}

/** Renders the Library with the Obsidian module installed (or not) and the Word module, over `vaults`. */
async function renderObsidian(
  vaults: ObsidianVault[],
  {
    installed = '0.1.0',
    obsidian = {}
  }: { installed?: string | null; obsidian?: Partial<Window['hub']['obsidian']> } = {}
) {
  const library: Library = {
    firstRun: false,
    catalog: true,
    components: [card(WORD_MODULE_ID, '1.2.0'), card(OBSIDIAN_ID, installed)]
  }
  const list = vi.fn(async () => vaults)
  window.hub = fakeHub({ library: { list: async () => library }, obsidian: { vaults: list, ...obsidian } })
  render(<LibraryScreen />)
  const article = await screen.findByRole('article', { name: 'Stylistic for Obsidian' })
  return { article, list }
}

/** The list row of the vault named `name`. */
function row(name: string): HTMLElement {
  return screen.getByText(name).closest('li')!
}

describe('the Obsidian card', () => {
  it('is named and described like the other cards', async () => {
    const { article } = await renderObsidian([], { installed: null })

    expect(within(article).getByText('The Stylistic pane in Obsidian.')).toBeTruthy()
  })

  it('shows no vaults section, and asks Obsidian for nothing, until the module is installed', async () => {
    const { article, list } = await renderObsidian([NOVEL], { installed: null })

    expect(within(article).queryByText('Your Obsidian vaults')).toBeNull()
    expect(within(article).getByRole('button', { name: 'Install' })).toBeTruthy()
    expect(list).not.toHaveBeenCalled()
  })

  it('lists each vault with its folder name, its full path and whether Stylistic is added', async () => {
    const { article, list } = await renderObsidian([NOVEL, STORIES])

    expect(await within(article).findByRole('heading', { name: 'Your Obsidian vaults' })).toBeTruthy()
    expect(
      within(article).getByText(
        'Stylistic found these vaults in Obsidian. Add it to each one where you write.'
      )
    ).toBeTruthy()
    expect(list).toHaveBeenCalledWith(OBSIDIAN_ID)
    const novel = row('Novel')
    expect(within(novel).getByText(NOVEL.path)).toBeTruthy()
    expect(within(novel).getByText('Not added')).toBeTruthy()
    expect(within(novel).getByRole('button', { name: 'Add Stylistic' })).toBeTruthy()
    const stories = row('Short stories')
    expect(within(stories).getByText(STORIES.path)).toBeTruthy()
    expect(within(stories).getByText('Added')).toBeTruthy()
    expect(within(stories).getByRole('button', { name: 'Remove' })).toBeTruthy()
    expect(within(stories).queryByRole('button', { name: 'Add Stylistic' })).toBeNull()
  })

  it('names a vault by its last folder, whichever way the path is spelled', async () => {
    await renderObsidian([{ path: 'C:/Users/Ana/Novel/', installed: false }])

    expect(await screen.findByText('Novel')).toBeTruthy()
  })

  it('adds Stylistic to the vault, then says the one step left in Obsidian right under that vault', async () => {
    const install = vi.fn(async () => undefined)
    const { article, list } = await renderObsidian([NOVEL, STORIES], { obsidian: { install } })
    await screen.findByText('Novel')
    list.mockResolvedValue([{ ...NOVEL, installed: true }, STORIES])

    fireEvent.click(
      await within(await screen.findByText('Novel').then(() => row('Novel'))).findByRole('button', {
        name: 'Add Stylistic'
      })
    )

    await waitFor(() => expect(install).toHaveBeenCalledWith(OBSIDIAN_ID, NOVEL.path))
    const notice = await within(article).findByText(/Open the Novel vault in Obsidian\./)
    expect(notice.textContent).toBe(
      'One step leftOpen the Novel vault in Obsidian. When Obsidian asks, choose “Trust author and enable plugins”. If Obsidian was already open, restart it.'
    )
    expect(row('Novel').nextElementSibling!.contains(notice)).toBe(true)
    expect(within(row('Novel')).getByText('Added')).toBeTruthy()
    expect(within(article).getAllByText('One step left')).toHaveLength(1)
  })

  it('does not show the step again on a later visit to the screen', async () => {
    const install = vi.fn(async () => undefined)
    const vaults = [NOVEL]
    const { list } = await renderObsidian(vaults, { obsidian: { install } })
    fireEvent.click(
      await within(await screen.findByText('Novel').then(() => row('Novel'))).findByRole('button', {
        name: 'Add Stylistic'
      })
    )
    list.mockResolvedValue([{ ...NOVEL, installed: true }])
    await screen.findByText('One step left')

    cleanup()
    await renderObsidian([{ ...NOVEL, installed: true }])

    expect(await screen.findByText('Added')).toBeTruthy()
    expect(screen.queryByText('One step left')).toBeNull()
  })

  it('removes Stylistic from a vault, then reads the vaults again and drops its step', async () => {
    const remove = vi.fn(async () => undefined)
    const install = vi.fn(async () => undefined)
    const { list } = await renderObsidian([NOVEL], { obsidian: { install, remove } })
    fireEvent.click(
      await within(await screen.findByText('Novel').then(() => row('Novel'))).findByRole('button', {
        name: 'Add Stylistic'
      })
    )
    list.mockResolvedValue([{ ...NOVEL, installed: true }])
    await screen.findByText('One step left')
    list.mockResolvedValue([NOVEL])

    fireEvent.click(within(row('Novel')).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(remove).toHaveBeenCalledWith(OBSIDIAN_ID, NOVEL.path))
    expect(await within(row('Novel')).findByRole('button', { name: 'Add Stylistic' })).toBeTruthy()
    expect(screen.queryByText('One step left')).toBeNull()
  })

  it('says there are no vaults, and nothing else, when Obsidian lists none', async () => {
    const { article } = await renderObsidian([])

    expect(
      await within(article).findByText(
        'No Obsidian vaults were found on this computer. Open Obsidian and create a vault, then come back here.'
      )
    ).toBeTruthy()
    expect(within(article).queryByText(/Stylistic found these vaults/)).toBeNull()
    expect(within(article).queryByRole('listitem')).toBeNull()
  })

  it('shows a vault whose folder is gone in the warning colour, with only Remove, which forgets it', async () => {
    const remove = vi.fn(async () => undefined)
    const { list } = await renderObsidian([STORIES, GONE], { obsidian: { remove } })
    const gone = await screen.findByText('Old drafts').then(() => row('Old drafts'))

    expect(within(gone).getByText(GONE.path)).toBeTruthy()
    expect(within(gone).getByText('Folder not found')).toBeTruthy()
    expect(within(gone).queryByText('Added')).toBeNull()
    expect(within(gone).queryByRole('button', { name: 'Add Stylistic' })).toBeNull()
    list.mockResolvedValue([STORIES])
    fireEvent.click(within(gone).getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(remove).toHaveBeenCalledWith(OBSIDIAN_ID, GONE.path))
    await waitFor(() => expect(screen.queryByText('Old drafts')).toBeNull())
  })

  it('shows one readable line, not the raw error, when adding to a vault fails', async () => {
    const install = vi.fn(async () => {
      throw new SyntaxError('Unexpected token } in JSON at position 4')
    })
    const { article } = await renderObsidian([NOVEL, STORIES], { obsidian: { install } })

    fireEvent.click(
      await within(await screen.findByText('Novel').then(() => row('Novel'))).findByRole('button', {
        name: 'Add Stylistic'
      })
    )

    const line = await within(article).findByText(ADD_FAILED)
    expect(row('Novel').nextElementSibling!.contains(line)).toBe(true)
    expect(article.textContent).not.toContain('Unexpected token')
    expect(screen.queryByText('One step left')).toBeNull()
    expect(within(row('Novel')).getByRole('button', { name: 'Add Stylistic' })).toBeTruthy()
  })

  it('clears the failure line when the user tries again', async () => {
    const install = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new SyntaxError('bad'))
      .mockResolvedValue(undefined)
    await renderObsidian([NOVEL], { obsidian: { install } })
    const add = async () =>
      fireEvent.click(
        await within(await screen.findByText('Novel').then(() => row('Novel'))).findByRole('button', {
          name: 'Add Stylistic'
        })
      )
    await add()
    await screen.findByText(ADD_FAILED)

    await add()

    await waitFor(() => expect(screen.queryByText(ADD_FAILED)).toBeNull())
  })

  it('shows why removing failed, and why the vaults could not be read', async () => {
    const remove = vi.fn(async () => {
      throw new Error('disk is read-only')
    })
    const { article } = await renderObsidian([STORIES], { obsidian: { remove } })
    fireEvent.click(
      await within(await screen.findByText('Short stories').then(() => row('Short stories'))).findByRole(
        'button',
        { name: 'Remove' }
      )
    )

    expect(await within(article).findByText('disk is read-only')).toBeTruthy()

    cleanup()
    const failing = await renderObsidian([], {
      obsidian: {
        vaults: async () => {
          throw new Error('Obsidian list unreadable')
        }
      }
    })
    expect(await within(failing.article).findByText('Obsidian list unreadable')).toBeTruthy()
  })
})

describe('the Word card', () => {
  it('renders as before: no vaults section, and no question to Obsidian', async () => {
    const { list } = await renderObsidian([NOVEL])
    const word = screen.getByRole('article', { name: 'Stylistic for Word' })

    expect(within(word).getByText('The Stylistic pane in Word.')).toBeTruthy()
    expect(word.textContent).toBe(
      'Stylistic for WordThe Stylistic pane in Word.Installed1.2.0Stable channel0.1.0Beta channel0.1.0ChannelStableBetaUninstall'
    )
    expect(within(word).queryByText('Your Obsidian vaults')).toBeNull()
    await within(screen.getByRole('article', { name: 'Stylistic for Obsidian' })).findByText('Novel')
    expect(list).toHaveBeenCalledTimes(1)
  })
})
