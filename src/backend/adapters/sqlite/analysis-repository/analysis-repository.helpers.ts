import { randomBytes } from 'node:crypto'

/**
 * The add-in writes a suggestion's id into Word content-control tags that outlive the analysis, so
 * ids must be unique for good, tag-safe (`[0-9a-f]`) and short: 64 random bits, 16 characters.
 */
export function suggestionId(): string {
  return randomBytes(8).toString('hex')
}
