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

/**
 * Worn-out phrases, from word-smith's Spanish pack (`ws-lang-es.md`, release 1.9.5, MIT; see
 * THIRD_PARTY_NOTICES.md), kept only where they were 100% precise on the writer's novel
 * (odd/tasks/static-checks.md L32). `{a|b}` is one choice, an empty choice makes it optional, and a
 * space also matches a comma, semicolon or colon, as in word-smith.
 */
export const CLICHES: readonly string[] = [
  '{tragó|tragué|tragaba|tragando} saliva',
  'un sudor frío',
  'ojos como platos',
  '{arqueó|arqueé|arqueaba|alzó|enarcó} una ceja',
  '{esbozó|esbozaba|esbocé|esbozando} una sonrisa',
  '{respiró|respiré|respiraba|respirando} hondo',
  'el tiempo {se detuvo|se había detenido|se hubiera detenido|se hubiese detenido|pareció detenerse|parecía detenerse|se paró}',
  'un escalofrío {le |me |te |nos |les |}recorrió',
  '{negro|negra|negros|negras} como {el carbón|la noche|el azabache}',
  '{no hace falta|no es necesario|está de más|sobra} decir que',
  '{se quedó|me quedé|te quedaste|nos quedamos|se quedaron|quedarse} de piedra',
  'a la velocidad de la luz',
  'a mil por hora',
  'cartas en el asunto',
  'de oreja a oreja',
  'el resto es historia',
  'las apariencias engañan',
  'silencio {ensordecedor|sepulcral}',
  'sin lugar a {dudas|duda}',
  'un nudo en {la garganta|el estómago}',
  'un {rayo|hilo|atisbo} de esperanza',
  '{blanco|blanca|blancos|blancas} como {la pared|la nieve|el papel|la leche}',
  '{contuvo|contuve|contuviste|contuvimos|contuvieron|conteniendo} {la respiración|el aliento}',
  '{dio|da|daba|dieron|ha dado} un vuelco'
]

/** Each vowel, accented or not, as the class that matches both: phrases match with or without accents. */
export const VOWEL_CLASSES: Readonly<Record<string, string>> = {
  a: '[aá]',
  á: '[aá]',
  e: '[eé]',
  é: '[eé]',
  i: '[ií]',
  í: '[ií]',
  o: '[oó]',
  ó: '[oó]',
  u: '[uúü]',
  ú: '[uúü]'
}
