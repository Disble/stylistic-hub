import { MAX_SIDE, SENT_TYPE } from './image-prepare.constants'

/** The size a picture is drawn at: its own, scaled to at most `MAX_SIDE` on the long side, then by `scale`. */
export function fitSize(width: number, height: number, scale: number): { width: number; height: number } {
  const ratio = Math.min(1, MAX_SIDE / Math.max(width, height)) * scale
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) }
}

/** The base64 part of a `data:` URL. */
export function base64Of(dataUrl: string): string {
  return dataUrl.slice(dataUrl.indexOf(',') + 1)
}

/** Reads a blob as a `data:` URL. */
export function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** The canvas as a JPEG blob at `quality`, or nothing when the browser cannot encode it. */
export function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, SENT_TYPE, quality))
}
