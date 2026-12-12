import { ATTEMPTS, MAX_BYTES, PROBLEMS, READABLE_TYPES, SENT_TYPE } from './image-prepare.constants'
import { base64Of, encode, fitSize, readAsDataUrl } from './image-prepare.helpers'
import type { PrepareResult } from './image-prepare.types'

/**
 * Turns a file the user attached into a picture a request can carry: decoded, drawn on white (so a
 * transparent PNG is not black), scaled down and re-encoded as JPEG, more compressed each attempt until it
 * weighs under what the server takes. The browser's own decoder and canvas do the work; nothing is stored.
 */
export async function prepareImage(file: File): Promise<PrepareResult> {
  const name = file.name || 'The image'
  if (!READABLE_TYPES.includes(file.type)) return { ok: false, problem: PROBLEMS.unsupported(name) }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return { ok: false, problem: PROBLEMS.unreadable(name) }
  }
  try {
    for (const { quality, scale } of ATTEMPTS) {
      const { width, height } = fitSize(bitmap.width, bitmap.height, scale)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) return { ok: false, problem: PROBLEMS.unreadable(name) }
      context.fillStyle = '#fff'
      context.fillRect(0, 0, width, height)
      context.drawImage(bitmap, 0, 0, width, height)
      const blob = await encode(canvas, quality)
      if (!blob) return { ok: false, problem: PROBLEMS.unreadable(name) }
      if (blob.size <= MAX_BYTES) {
        const data = base64Of(await readAsDataUrl(blob))
        return { ok: true, image: { id: crypto.randomUUID(), name, mimeType: SENT_TYPE, data } }
      }
    }
    return { ok: false, problem: PROBLEMS.tooLarge(name) }
  } finally {
    bitmap.close()
  }
}
