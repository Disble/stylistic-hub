/** The longest side a picture keeps: larger ones are scaled down, as models resize them anyway. */
export const MAX_SIDE = 1568

/**
 * The most bytes one picture may weigh once resized, so four of them and the profile fit the server's request
 * limit (`PROPOSAL_IMAGE_MAX_LENGTH` is this in base64, with room).
 */
export const MAX_BYTES = 1_400_000

/** Most pictures one message carries. */
export const MAX_IMAGES = 4

/** What the window reads a picture from: the types a browser decodes that models also take in. */
export const READABLE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

/** The type every picture is sent as: models all read JPEG, and a re-encoded picture has a size to bound. */
export const SENT_TYPE = 'image/jpeg'

/** How hard each attempt compresses, and how much it scales the picture down, until it weighs under `MAX_BYTES`. */
export const ATTEMPTS = [
  { quality: 0.9, scale: 1 },
  { quality: 0.8, scale: 0.85 },
  { quality: 0.7, scale: 0.7 },
  { quality: 0.6, scale: 0.55 },
  { quality: 0.5, scale: 0.4 }
]

/** What the writer reads when a picture cannot go with the message. */
export const PROBLEMS = {
  unsupported: (name: string) => `${name} is not an image Pi can read. Use a PNG, JPEG, WebP or GIF.`,
  unreadable: (name: string) => `${name} could not be opened as an image.`,
  tooLarge: (name: string) => `${name} is too large to send, even resized. Try a smaller image.`,
  tooMany: `Pi reads up to ${MAX_IMAGES} images per message.`
}
