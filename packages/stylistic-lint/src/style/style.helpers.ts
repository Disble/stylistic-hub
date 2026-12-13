import type { Finding } from '../finding/index.js'
import { SPACES_ONLY } from '../tokenize/index.js'
import type { Token } from '../tokenize/index.js'
import { CACOPHONY_SUFFIXES, CACOPHONY_WINDOW } from './style.constants.js'

/** The same word twice with only spaces between («el el»): the fix is the word once. */
export function duplicates(text: string, tokens: readonly Token[]): Finding[] {
  const findings: Finding[] = []
  for (let i = 1; i < tokens.length; i += 1) {
    const left = tokens[i - 1]!
    const right = tokens[i]!
    if (left.norm !== right.norm || !SPACES_ONLY.test(text.slice(left.end, right.start))) continue
    findings.push({
      rule: 'STYLE_DUPLICATE',
      layer: 'style',
      category: 'estilo',
      severity: 'high',
      start: left.start,
      end: right.end,
      text: text.slice(left.start, right.end),
      replacement: left.text,
      message: `«${left.text}» está escrito dos veces seguidas.`
    })
  }
  return findings
}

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
