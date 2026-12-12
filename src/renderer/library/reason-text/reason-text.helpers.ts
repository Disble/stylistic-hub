import { REASONS } from './reason-text.constants'

/** A code the hub does not describe, as words. */
export const words = (code: string): string => code.replaceAll('_', ' ')

/** Why, in plain words: a known code, with what follows `code: ` in brackets; anything else as words. */
function reasonText(reason: string): string {
  const [code = '', ...rest] = reason.split(': ')
  const known = REASONS[code]
  if (!known) return words(reason)
  return rest.length ? `${known} (${rest.join(': ')})` : known
}

/** `: why` when there is a reason, else nothing. */
export const because = (reason: string | null): string => (reason ? `: ${reasonText(reason)}` : '')
