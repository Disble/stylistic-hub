import { catalogSchema } from '../../../src/shared/signing/documents'

/** The schema of the catalog source. */
export const catalogSourceSchema = catalogSchema.omit({ serial: true, expires: true })
