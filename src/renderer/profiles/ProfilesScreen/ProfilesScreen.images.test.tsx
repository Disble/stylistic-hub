// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ProfileDocument, ProposalCapabilities } from '../../../shared/bridge'
import { fakeHub, proposalGate } from '../../fake-hub'
import { fakeCanvas } from '../image-prepare/fake-canvas'
import { ProfilesScreen } from './ProfilesScreen'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** A document with a stored profile. */
const HOUSE: ProfileDocument = {
  id: 'd1',
  title: 'La casa del río',
  genre: 'narrativa-literaria',
  profile: { markdown: '# Perfil\n\n- No explicitar sujetos.\n', updatedAt: '2026-12-10T09:00:00.000Z' }
}

/** What the picture a stubbed canvas encodes carries as base64: a thousand zero bytes. */
const ENCODED = btoa(String.fromCharCode(...new Uint8Array(1000)))

/** Shows the screen over a hub whose model reads images unless `capabilities` says otherwise. */
async function open(
  options: {
    capabilities?: () => Promise<ProposalCapabilities>
    propose?: typeof window.hub.profiles.propose
  } = {}
) {
  const propose = vi.fn(
    options.propose ?? (async (_id: string, markdown: string) => ({ markdown, summary: '' }))
  )
  window.hub = fakeHub({
    profiles: {
      list: async () => [HOUSE],
      get: async () => HOUSE,
      propose,
      ...(options.capabilities ? { capabilities: options.capabilities } : {})
    }
  })
  render(<ProfilesScreen />)
  await screen.findByRole('textbox', { name: 'Profile' })
  return { propose }
}

/** A picture file, as the user attaches it. */
function picture(name = 'cat.png', type = 'image/png'): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type })
}

/** The composer's message box. */
function box(): HTMLTextAreaElement {
  return screen.getByRole('textbox', { name: 'Message to Pi' }) as HTMLTextAreaElement
}

/** Attaches `files` through the attach button's file chooser. */
async function attach(...files: File[]) {
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Attach images' }).getAttribute('aria-disabled')).toBeNull()
  )
  fireEvent.change(screen.getByLabelText('Choose images'), { target: { files } })
}

/** The thumbnails waiting in the composer. */
function waiting() {
  return screen
    .queryAllByRole('button', { name: /^View / })
    .map((button) => button.getAttribute('aria-label'))
}

describe('ProfilesScreen: images for Pi', () => {
  it('attaches a picture with the attach button, shows its thumbnail and lets the user remove it', async () => {
    fakeCanvas({})
    await open()

    await attach(picture('cat.png'))

    expect(await screen.findByRole('button', { name: 'View cat.png' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Remove cat.png' }))
    expect(waiting()).toEqual([])
  })

  it('attaches a picture pasted with no text beside it, and leaves pasted text to the box', async () => {
    fakeCanvas({})
    await open()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Attach images' }).getAttribute('aria-disabled')).toBeNull()
    )

    const text = fireEvent.paste(box(), {
      clipboardData: { files: [picture('paste.png')], getData: () => 'hola' }
    })
    const image = fireEvent.paste(box(), {
      clipboardData: { files: [picture('paste.png')], getData: () => '' }
    })

    expect(text).toBe(true)
    expect(image).toBe(false)
    expect(await screen.findByRole('button', { name: 'View paste.png' })).toBeTruthy()
    expect(waiting()).toEqual(['View paste.png'])
  })

  it('attaches pictures dropped on the composer', async () => {
    fakeCanvas({})
    await open()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Attach images' }).getAttribute('aria-disabled')).toBeNull()
    )

    fireEvent.drop(box().closest('form')!, {
      dataTransfer: { files: [picture('drop.png')], types: ['Files'] }
    })

    expect(await screen.findByRole('button', { name: 'View drop.png' })).toBeTruthy()
  })

  it('sends the pictures to Pi with the message, resized, and shows them in the message in the thread', async () => {
    const drawn = fakeCanvas({ width: 3200, height: 1600 })
    const { propose } = await open()
    await attach(picture('cat.png'))
    await screen.findByRole('button', { name: 'View cat.png' })

    fireEvent.change(box(), { target: { value: 'Usa este ejemplo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(propose).toHaveBeenCalledWith(
      'd1',
      HOUSE.profile.markdown,
      'Usa este ejemplo',
      expect.objectContaining({ images: [{ mimeType: 'image/jpeg', data: ENCODED }] })
    )
    expect(drawn[0]).toMatchObject({ width: 1568, height: 784 })
    // The composer let go of the picture; the thread now holds it, in the writer's message.
    const thread = screen.getByText('Usa este ejemplo').closest('div')!
    expect(within(thread).getByRole('button', { name: 'View cat.png' })).toBeTruthy()
    expect(waiting()).toEqual(['View cat.png'])
  })

  it('opens a picture of the thread larger, and Esc closes it', async () => {
    fakeCanvas({})
    await open()
    await attach(picture('cat.png'))
    await screen.findByRole('button', { name: 'View cat.png' })
    fireEvent.change(box(), { target: { value: 'Mira' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    fireEvent.click(screen.getByRole('button', { name: 'View cat.png' }))

    // Fluent's focus manager can hold the dialog aria-hidden for a moment: look past it, also when it must be gone.
    const dialog = await screen.findByRole('dialog', { hidden: true })
    expect(within(dialog).getByRole('img', { name: 'cat.png', hidden: true }).getAttribute('src')).toBe(
      `data:image/jpeg;base64,${ENCODED}`
    )
    fireEvent.keyDown(dialog, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog', { hidden: true })).toBeNull())
  })

  it('sends a follow-up without the pictures of the first message', async () => {
    fakeCanvas({})
    const { propose } = await open({
      propose: async () => ({ markdown: '# Perfil\n\n- Otra regla.\n', summary: 'Cambié una regla.' })
    })
    await attach(picture('cat.png'))
    await screen.findByRole('button', { name: 'View cat.png' })
    fireEvent.change(box(), { target: { value: 'Primero' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await screen.findByRole('button', { name: 'Keep' })

    fireEvent.change(box(), { target: { value: 'Segundo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => expect(propose).toHaveBeenCalledTimes(2))
    expect(propose.mock.calls[1]?.[3]).not.toHaveProperty('images')
    expect(propose.mock.calls[1]?.[3]).toHaveProperty('onProgress')
  })

  it('keeps the pictures in the order they were chosen, whichever finishes resizing first', async () => {
    fakeCanvas({})
    const bitmap = createImageBitmap as unknown as ReturnType<typeof vi.fn>
    bitmap.mockImplementationOnce(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ width: 10, height: 10, close: () => undefined }), 60)
        )
    )
    await open()

    await attach(picture('slow.png'), picture('fast.png'))

    await waitFor(() => expect(waiting()).toHaveLength(2))
    expect(waiting()).toEqual(['View slow.png', 'View fast.png'])
  })

  it('takes at most four pictures a message and says so', async () => {
    fakeCanvas({})
    await open()

    await attach(...['a', 'b', 'c', 'd', 'e'].map((name) => picture(`${name}.png`)))

    await waitFor(() => expect(waiting()).toHaveLength(4))
    expect(screen.getByRole('alert').textContent).toBe('Pi reads up to 4 images per message.')
  })

  it.each([
    [
      'a file that is not an image',
      () => picture('notes.pdf', 'application/pdf'),
      'notes.pdf is not an image Pi can read. Use a PNG, JPEG, WebP or GIF.'
    ],
    [
      'a picture too large to send',
      () => picture('huge.png'),
      'huge.png is too large to send, even resized. Try a smaller image.'
    ]
  ])('explains %s instead of dropping it silently', async (_name, file, message) => {
    fakeCanvas({ bytes: () => 2_000_000 })
    await open()

    await attach(file())

    expect((await screen.findByRole('alert')).textContent).toBe(message)
    expect(waiting()).toEqual([])
  })

  it('does not send while a picture is still being resized', async () => {
    fakeCanvas({})
    const { propose } = await open()
    await attach(picture('cat.png'))
    fireEvent.change(box(), { target: { value: 'Mira' } })

    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(propose).not.toHaveBeenCalled()
    await screen.findByRole('button', { name: 'View cat.png' })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    expect(propose).toHaveBeenCalledOnce()
  })

  it('marks the composer while files are dragged over it, and not for anything else', async () => {
    await open()
    const form = box().closest('form')!
    const resting = form.className

    expect(fireEvent.dragOver(form, { dataTransfer: { types: ['text/plain'], files: [] } })).toBe(true)
    expect(form.className).toBe(resting)
    expect(fireEvent.dragOver(form, { dataTransfer: { types: ['Files'], files: [] } })).toBe(false)
    expect(form.className).not.toBe(resting)
    fireEvent.dragLeave(form, { relatedTarget: document.body })
    expect(form.className).toBe(resting)
  })

  it('ignores a drop that carries no files', async () => {
    await open()

    const handled = fireEvent.drop(box().closest('form')!, {
      dataTransfer: { types: ['text/plain'], files: [] }
    })

    expect(handled).toBe(true)
    expect(waiting()).toEqual([])
  })

  it('takes no pictures while Pi is working on the last message', async () => {
    fakeCanvas({})
    const gate = proposalGate()
    await open({ propose: gate.propose })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Attach images' }).getAttribute('aria-disabled')).toBeNull()
    )
    fireEvent.change(box(), { target: { value: 'Primero' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    fireEvent.paste(box(), { clipboardData: { files: [picture()], getData: () => '' } })
    fireEvent.drop(box().closest('form')!, { dataTransfer: { files: [picture()], types: ['Files'] } })

    expect(waiting()).toEqual([])
    expect(screen.queryByText(/Preparing/)).toBeNull()
  })

  it('says it is preparing the pictures while it resizes them', async () => {
    fakeCanvas({})
    await open()

    await attach(picture('a.png'), picture('b.png'))

    expect(screen.getByText('Preparing the images…')).toBeTruthy()
    await waitFor(() => expect(waiting()).toHaveLength(2))
    expect(screen.queryByText(/Preparing/)).toBeNull()
  })

  describe('when the chosen model reads no images', () => {
    const REASON =
      'The chosen model (DeepSeek) does not read images. Choose another on the Provider screen to attach images.'
    const blind = async () => ({ images: false, imagesReason: REASON })

    it('disables the attach button and gives the reason', async () => {
      await open({ capabilities: blind })

      const button = await screen.findByRole('button', { name: 'Attach images' })
      await waitFor(() => expect(button.getAttribute('aria-disabled')).toBe('true'))
      expect(button.getAttribute('title')).toBe(REASON)
      expect(button.getAttribute('aria-describedby')).toBe(screen.getByText(REASON).id)
    })

    it('refuses a picture pasted or dropped, with the same reason, and sends no pictures', async () => {
      fakeCanvas({})
      const { propose } = await open({ capabilities: blind })
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Attach images' }).getAttribute('aria-disabled')).toBe(
          'true'
        )
      )

      fireEvent.paste(box(), { clipboardData: { files: [picture()], getData: () => '' } })
      expect((await screen.findByRole('alert')).textContent).toBe(REASON)
      fireEvent.drop(box().closest('form')!, { dataTransfer: { files: [picture()], types: ['Files'] } })
      fireEvent.change(box(), { target: { value: 'Hola' } })
      fireEvent.click(screen.getByRole('button', { name: 'Send' }))

      expect(waiting()).toEqual([])
      expect(propose.mock.calls[0]?.[3]).not.toHaveProperty('images')
    })
  })

  it('keeps attaching off, with a reason, when the hub cannot say what the model reads', async () => {
    await open({
      capabilities: async () => {
        throw new Error('The hub server could not be reached (ECONNREFUSED).')
      }
    })

    const button = await screen.findByRole('button', { name: 'Attach images' })
    await waitFor(() => expect(button.getAttribute('aria-disabled')).toBe('true'))
    expect(button.getAttribute('title')).toBe('Pi cannot read images right now.')
  })

  it('leaves a message with no pictures as it was: no images are sent and nothing extra shows', async () => {
    const { propose } = await open()

    await act(async () => {
      fireEvent.change(box(), { target: { value: 'Hola' } })
      fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    })

    expect(propose.mock.calls[0]?.[3]).not.toHaveProperty('images')
    expect(screen.queryByRole('list', { name: 'Attached images' })).toBeNull()
  })

  it('returns the sent picture to an editable draft on Cancel', async () => {
    fakeCanvas({})
    const gate = proposalGate()
    await open({ propose: gate.propose })
    await attach(picture())
    await screen.findByRole('button', { name: 'View cat.png' })
    fireEvent.change(box(), { target: { value: 'A typo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(box().value).toBe('A typo')
    fireEvent.click(screen.getByRole('button', { name: 'Remove cat.png' }))
    expect(waiting()).toEqual([])
  })
})
