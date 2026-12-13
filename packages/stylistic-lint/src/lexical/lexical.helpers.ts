import type { Finding } from '../finding/index.js'
import type { Token } from '../tokenize/index.js'

/** Lower case without diacritics (accents, diaeresis, the tilde of ñ): the "same letters" test. */
export function fold(word: string): string {
  return word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/**
 * The one suggestion that differs from `word` only by diacritics ("despues" → "después",
 * "pinguino" → "pingüino"), or `undefined` when there is none or more than one. Hunspell's own
 * order often puts a worse candidate first ("despues" → "despees"), so this is the only case in
 * which the lexical layer is certain enough to offer a replacement.
 */
export function accentOnlyCandidate(word: string, suggestions: readonly string[]): string | undefined {
  const target = fold(word)
  const matches = [
    ...new Set(suggestions.filter((candidate) => candidate !== word && fold(candidate) === target))
  ]
  return matches.length === 1 ? matches[0] : undefined
}

/** Whether every letter is upper case and there are at least two letters ("ONU", "ADN"). */
export function isAllCaps(word: string): boolean {
  return word.length > 1 && word === word.toUpperCase() && word !== word.toLowerCase()
}

/** Whether the first letter is upper case and the rest are not all upper case ("Kirito"). */
export function isCapitalized(word: string): boolean {
  const first = word.charAt(0)
  return first !== first.toLowerCase() && !isAllCaps(word)
}

/** An unknown capitalized word inside a sentence: probably a name, so a low-severity comment. */
export function nameFinding(token: Token): Finding {
  return {
    rule: 'SPELL_UNKNOWN_NAME',
    layer: 'lexical',
    category: 'ortografia',
    severity: 'low',
    start: token.start,
    end: token.end,
    text: token.text,
    message: `«${token.text}» no está en el diccionario; si es un nombre propio, agrégalo a tus palabras.`
  }
}

/**
 * An unknown word. It gets a `replacement` only when exactly one candidate differs from it by
 * diacritics alone; otherwise it is a comment listing the candidates, if any.
 */
export function unknownWordFinding(token: Token, form: string, candidates: readonly string[]): Finding {
  const base = {
    rule: 'SPELL_UNKNOWN',
    layer: 'lexical' as const,
    category: 'ortografia' as const,
    start: token.start,
    end: token.end,
    text: token.text
  }
  const replacement = accentOnlyCandidate(form, candidates)
  if (replacement !== undefined) {
    return {
      ...base,
      severity: 'high',
      replacement,
      message: `«${token.text}» no está en el diccionario; lo correcto es «${replacement}».`
    }
  }
  if (candidates.length === 0) {
    return { ...base, severity: 'medium', message: `«${token.text}» no está en el diccionario.` }
  }
  return {
    ...base,
    severity: 'medium',
    suggestions: [...candidates],
    message: `«${token.text}» no está en el diccionario. Posibles: ${candidates.map((c) => `«${c}»`).join(', ')}.`
  }
}
