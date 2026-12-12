import type { z } from 'zod'
import type {
  catalogSchema,
  componentSchema,
  envelopeSchema,
  keyListSchema,
  keyRoleSchema
} from './documents.schema'

/** What a key may sign. */
export type KeyRole = z.infer<typeof keyRoleSchema>
/** A parsed `keys.json`. */
export type KeyList = z.infer<typeof keyListSchema>
/** A parsed signature envelope. */
export type Envelope = z.infer<typeof envelopeSchema>
/** A parsed `component.json`. */
export type Component = z.infer<typeof componentSchema>
/** A parsed `catalog.json`. */
export type Catalog = z.infer<typeof catalogSchema>
