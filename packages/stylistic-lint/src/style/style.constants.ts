/**
 * Function words that never count as a lexical echo. A curated list rather than an adopted one:
 * `stopwords-iso`'s Spanish list (732 words) also holds content words such as «actualmente»,
 * «anterior» or «aproximadamente», whose repetition is exactly what the echo check must report.
 */
export const FUNCTION_WORDS: ReadonlySet<string> = new Set(
  `
  el la los las lo un una unos unas al del
  a ante bajo cabe con contra de desde durante en entre hacia hasta mediante para por según sin so sobre tras versus vía
  y e ni o u pero sino mas aunque porque pues que si como cuando donde mientras
  yo tú él ella ello nosotros nosotras vosotros vosotras ellos ellas usted ustedes
  me te se nos os le les mí ti sí conmigo contigo consigo
  mi mis tu tus su sus nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras
  mío mía míos mías tuyo tuya tuyos tuyas suyo suya suyos suyas
  este esta esto estos estas ese esa eso esos esas aquel aquella aquello aquellos aquellas
  qué quién quiénes cuál cuáles cómo cuándo dónde cuánto cuánta cuántos cuántas
  quien quienes cual cuales cuyo cuya cuyos cuyas cuanto cuanta cuantos cuantas
  no sí ya muy más menos tan tanto tanta tantos tantas también tampoco
  ser soy eres es somos sois son era eras éramos erais eran fue fueron sido siendo sea sean
  estar estoy estás está estamos estáis están estaba estaban estuvo estado estando esté estén
  haber he has ha hemos habéis han había habías habíamos habíais habían hubo habido habiendo haya hayan hubiera
  `
    .trim()
    .split(/\s+/)
)

/** Default window of the echo check, in content words. */
export const ECHO_WINDOW = 30
/** Words shorter than this (in characters) are not checked for echoes. */
export const ECHO_MIN_LENGTH = 5
/** Two suffix words closer than this many words make a cacophony. */
export const CACOPHONY_WINDOW = 6
/** Noun suffixes that sound alike when close together. */
export const CACOPHONY_SUFFIXES = ['ción', 'miento'] as const

/** Above this many cached stems the cache is cleared, so a long-lived process stays bounded. */
export const MAX_CACHED_STEMS = 200_000

/** An adverb in -mente has a base («rápida») of at least this many letters; «mente», «demente» do not. */
export const MENTE_MIN_BASE = 3
/**
 * Words ending in -mente that are not adverbs: adjectives («vehemente»), and subjunctives and
 * imperatives of -mentar verbs («lamente», «alimente»). Without a dictionary this short list is
 * what keeps them out of the cacophony check.
 */
export const NOT_ADVERBS_IN_MENTE: ReadonlySet<string> = new Set(
  `
  clemente inclemente vehemente
  lamente comente aumente fomente alimente experimente documente argumente implemente complemente
  incremente atormente cimente fragmente segmente sedimente cumplimente suplemente reglamente
  `
    .trim()
    .split(/\s+/)
)
