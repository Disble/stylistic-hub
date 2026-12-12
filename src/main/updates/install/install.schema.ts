import { z } from 'zod'
import { componentSchema, envelopeSchema } from '../../../shared/signing/documents'

/** `<id>/<version>.json`: the verified component.json of an installed version and the envelope that signed it. */
export const installedSchema = z.object({ component: componentSchema, envelope: envelopeSchema })

/** An installed version's record. */
export type InstalledVersion = z.infer<typeof installedSchema>
