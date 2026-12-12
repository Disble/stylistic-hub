// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeCanvas } from './fake-canvas'
import { prepareImage } from './image-prepare'
import { fitSize } from './image-prepare.helpers'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** A file of the given type, as the user attaches it. */
function file(name: string, type: string): File {
  return new File([new Uint8Array([1, 2, 3])], name, { type })
}

describe('fitSize', () => {
  it('keeps a picture that fits and scales a large one to the longest side, keeping its shape', () => {
    expect(fitSize(800, 600, 1)).toEqual({ width: 800, height: 600 })
    expect(fitSize(3136, 1568, 1)).toEqual({ width: 1568, height: 784 })
    expect(fitSize(1000, 1000, 0.5)).toEqual({ width: 500, height: 500 })
    expect(fitSize(1, 4000, 1)).toEqual({ width: 1, height: 1568 })
  })
})

describe('prepareImage', () => {
  it('resizes a large picture to fit and sends it as JPEG in base64, under the name it had', async () => {
    const drawn = fakeCanvas({ width: 3200, height: 1600 })

    const result = await prepareImage(file('cat.png', 'image/png'))

    expect(result).toMatchObject({ ok: true, image: { name: 'cat.png', mimeType: 'image/jpeg' } })
    expect(result.ok && result.image.data).toBe(btoa(String.fromCharCode(...new Uint8Array(1000))))
    expect(drawn).toEqual([{ width: 1568, height: 784, quality: 0.9 }])
  })

  it('compresses harder and scales further until the picture weighs under the limit', async () => {
    const drawn = fakeCanvas({ width: 1000, height: 1000, bytes: (_quality, { width }) => width * 1800 })

    const result = await prepareImage(file('big.jpg', 'image/jpeg'))

    expect(result.ok).toBe(true)
    expect(drawn.map((attempt) => attempt.quality)).toEqual([0.9, 0.8, 0.7])
    expect(drawn.at(-1)).toMatchObject({ width: 700, height: 700 })
  })

  it('says a picture is too large when even the last attempt weighs too much', async () => {
    fakeCanvas({ bytes: () => 2_000_000 })

    const result = await prepareImage(file('huge.png', 'image/png'))

    expect(result).toEqual({
      ok: false,
      problem: 'huge.png is too large to send, even resized. Try a smaller image.'
    })
  })

  it('refuses a file that is not an image models read, without decoding it', async () => {
    fakeCanvas({})

    const result = await prepareImage(file('notes.pdf', 'application/pdf'))

    expect(result).toEqual({
      ok: false,
      problem: 'notes.pdf is not an image Pi can read. Use a PNG, JPEG, WebP or GIF.'
    })
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('says an image that cannot be decoded could not be opened', async () => {
    fakeCanvas({ undecodable: true })

    expect(await prepareImage(file('broken.png', 'image/png'))).toEqual({
      ok: false,
      problem: 'broken.png could not be opened as an image.'
    })
  })

  it('says a picture could not be opened when the browser gives no canvas to draw it on', async () => {
    fakeCanvas({ noContext: true })

    expect(await prepareImage(file('cat.png', 'image/png'))).toEqual({
      ok: false,
      problem: 'cat.png could not be opened as an image.'
    })
  })

  it('says a picture could not be opened when the browser cannot encode it', async () => {
    fakeCanvas({ noBlob: true })

    expect(await prepareImage(file('cat.png', 'image/png'))).toEqual({
      ok: false,
      problem: 'cat.png could not be opened as an image.'
    })
  })

  it('calls a picture with no name "The image" when it has to be mentioned', async () => {
    fakeCanvas({ undecodable: true })

    expect(await prepareImage(file('', 'image/png'))).toEqual({
      ok: false,
      problem: 'The image could not be opened as an image.'
    })
  })
})
