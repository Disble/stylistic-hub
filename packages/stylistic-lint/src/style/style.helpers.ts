import type { Finding } from '../finding/index.js'
import type { Token } from '../tokenize/index.js'
import { CACOPHONY_SUFFIXES, CACOPHONY_WINDOW, VOWEL_CLASSES } from './style.constants.js'

/**
 * Two -mente adverbs (`isMenteAdverb`), or two words with one of the cacophony suffixes, within
 * a few words in the same sentence.
 */
export function cacophonies(tokens: readonly Token[], isMenteAdverb: (token: Token) => boolean): Finding[] {
  const findings: Finding[] = []
  const kinds: { name: string; test: (t: Token) => boolean }[] = [
    { name: '-mente', test: isMenteAdverb },
    ...CACOPHONY_SUFFIXES.map((suffix) => ({
      name: `-${suffix}`,
      test: (t: Token) => t.norm.endsWith(suffix) && [...t.norm].length >= suffix.length + 2
    }))
  ]
  for (const kind of kinds) {
    let previous: Token | undefined
    for (const token of tokens) {
      if (!kind.test(token)) continue
      if (
        previous &&
        previous.sentence === token.sentence &&
        token.index - previous.index <= CACOPHONY_WINDOW
      ) {
        findings.push({
          rule: 'STYLE_CACOPHONY',
          layer: 'style',
          category: 'estilo',
          severity: 'low',
          start: token.start,
          end: token.end,
          text: token.text,
          related: { start: previous.start, end: previous.end },
          message: `Cacofonía: «${previous.text}» y «${token.text}» terminan en ${kind.name} muy cerca.`
        })
      }
      previous = token
    }
  }
  return findings
}

/** The echo of `token`, `distance` content words after `earlier`, which shares its stem. */
export function echoFinding(token: Token, earlier: Token, distance: number): Finding {
  const words = `${distance} ${distance === 1 ? 'palabra' : 'palabras'} de distancia`
  return {
    rule: 'STYLE_ECHO',
    layer: 'style',
    category: 'estilo',
    severity: 'low',
    start: token.start,
    end: token.end,
    text: token.text,
    related: { start: earlier.start, end: earlier.end },
    message:
      earlier.norm === token.norm
        ? `Eco léxico: «${token.text}» se repite a ${words}.`
        : `Eco léxico: «${token.text}» repite la raíz de «${earlier.text}» a ${words}.`
  }
}

/** The regular expression of one `CLICHES` pattern: whole words, any case, with or without accents. */
export function clicheExpression(pattern: string): RegExp {
  const literal = (part: string) =>
    [...part]
      .map(
        (char) =>
          VOWEL_CLASSES[char] ?? (char === ' ' ? '[\\s,;:]+' : char.replace(/[.*+?^$()[\]\\]/g, '\\$&'))
      )
      .join('')
  // Each piece after a `{` is `choices}rest`; the first piece has no choices.
  const body = pattern
    .split('{')
    .map((piece, index) => {
      if (index === 0) return literal(piece)
      const close = piece.indexOf('}')
      return `(?:${piece.slice(0, close).split('|').map(literal).join('|')})${literal(piece.slice(close + 1))}`
    })
    .join('')
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'giu')
}

/** Every worn-out phrase of `expressions` in `text`. */
export function cliches(text: string, expressions: readonly RegExp[]): Finding[] {
  return expressions.flatMap((expression) =>
    [...text.matchAll(expression)].map((match) => ({
      rule: 'STYLE_CLICHE',
      layer: 'style' as const,
      category: 'estilo' as const,
      severity: 'low' as const,
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
      message: `Frase gastada: «${match[0]}».`
    }))
  )
}
