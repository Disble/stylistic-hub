/** A picture ready to go with a message. */
export interface PiImage {
  /** Tells it apart from the others of the message. */
  id: string
  /** The file's name, for the thumbnail's label. */
  name: string
  mimeType: string
  /** The bytes in base64, resized to fit what a request may carry. */
  data: string
}

/** What preparing a picture came to: the picture, or a sentence saying why not. */
export type PrepareResult = { ok: true; image: PiImage } | { ok: false; problem: string }
