import { vi } from 'vitest'

/**
 * Stands in for the browser's decoder and canvas in a test, which happy-dom lacks: every picture decodes to
 * `width`×`height`, and a canvas encodes to a blob of `bytes(quality, canvas)` bytes, so a test chooses what a
 * resize comes to. Returns what the canvases were drawn at. Undo with `vi.unstubAllGlobals()` and
 * `vi.restoreAllMocks()`.
 */
export function fakeCanvas(options: {
  width?: number
  height?: number
  bytes?: (quality: number, canvas: { width: number; height: number }) => number
  undecodable?: boolean
  /** The canvas has no 2D context. */
  noContext?: boolean
  /** The canvas cannot encode a blob. */
  noBlob?: boolean
}) {
  const {
    width = 3200,
    height = 1600,
    bytes = () => 1000,
    undecodable = false,
    noContext = false,
    noBlob = false
  } = options
  const drawn: { width: number; height: number; quality: number }[] = []
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn(
      undecodable
        ? async () => {
            throw new Error('The source image could not be decoded.')
          }
        : async () => ({ width, height, close: () => undefined })
    )
  )
  const context = { fillStyle: '', fillRect: () => undefined, drawImage: () => undefined }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => (noContext ? null : context) as unknown as RenderingContext
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    callback,
    _type,
    quality
  ) {
    const size = { width: this.width, height: this.height }
    drawn.push({ ...size, quality: quality as number })
    if (noBlob) return callback(null)
    callback(new Blob([new Uint8Array(bytes(quality as number, size))], { type: 'image/jpeg' }))
  })
  return drawn
}
