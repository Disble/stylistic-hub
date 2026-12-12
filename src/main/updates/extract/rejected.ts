import type { ExtractRejection } from './extract.types'

/** A rejection raised while walking the entries. */
export class Rejected extends Error {
  constructor(readonly reason: ExtractRejection) {
    super(reason)
  }
}
