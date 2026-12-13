import {
  afterOpeningMark,
  endsWith,
  lastWordOf,
  matchCase,
  sequence,
  startsClauseOrFollows,
  words
} from './context.helpers.js'
import type { ContextRule } from './context.types.js'

/** Every simple form of the auxiliary *haber*, the infinitive and the gerund included. */
const HABER_AUX = words(`
  he has ha hemos habéis han
  había habías habíamos habíais habían
  hube hubiste hubo hubimos hubisteis hubieron
  habré habrás habrá habremos habréis habrán
  habría habrías habríamos habríais habrían
  haya hayas hayamos hayáis hayan
  hubiera hubieras hubiéramos hubierais hubieran
  hubiese hubieses hubiésemos hubieseis hubiesen
  haber habiendo
`)

/** Forms of *ir* that start the periphrasis *ir a ver* ("vamos a ver si…"). */
const IR_FORMS = words('voy vas vamos vais')

/** Interrogative and exclamative words that need an accent in direct questions, without it. */
const INTERROGATIVES: ReadonlyMap<string, string> = new Map([
  ['que', 'qué'],
  ['como', 'cómo'],
  ['cuando', 'cuándo'],
  ['donde', 'dónde'],
  ['adonde', 'adónde'],
  ['quien', 'quién'],
  ['quienes', 'quiénes'],
  ['cual', 'cuál'],
  ['cuales', 'cuáles'],
  ['cuanto', 'cuánto'],
  ['cuanta', 'cuánta'],
  ['cuantos', 'cuántos'],
  ['cuantas', 'cuántas']
])

/**
 * Verbs of thinking and saying that take a direct *que* clause, so *de que* after them is
 * dequeísmo ("pienso de que…"). Verbs that do take *de* are left out on purpose: *alegrarse*,
 * *acordarse*, *asegurarse*, *darse cuenta*.
 */
const DEQUEISMO_VERBS = words(`
  pienso piensas piensa pensamos piensan pensaba pensaban pensé pensó pensaron
  creo crees cree creemos creen creía creían creí creyó creyeron
  opino opinas opina opinamos opinan opinaba opinó
  considero consideras considera consideramos consideran consideraba consideró
  supongo supones supone suponemos suponen suponía supuse supuso
  imagino imaginas imagina imaginamos imaginan imaginaba imaginé imaginó
  digo dices dice decimos dicen decía dije dijo dijimos dijeron
  comento comenta comentan comentó comentaron
  afirmo afirma afirman afirmó afirmaron
`)

/** Forms of *dar* in *darse cuenta de que*. */
const DAR_FORMS = words(`
  doy das da damos dan daba dabas dábamos daban di diste dio dimos dieron
  dé des demos den diera dieras diéramos dieran dando dar
`)

/** The preposition *de*. */
const DE = words('de')
/** The conjunction *que*. */
const QUE = words('que')
/** The conjunction *si*. */
const SI = words('si')
/** The infinitive *haber*, mistaken for *a ver*. */
const HABER = words('haber')
/** The preposition *a*. */
const A = words('a')
/** The preposition *por*. */
const POR = words('por')
/** *hay*, mistaken for the adverb *ahí*. */
const HAY = words('hay')
/** *cuenta*, in *darse cuenta de que*. */
const CUENTA = words('cuenta')
/** *pesar*, in *a pesar de que*. */
const PESAR = words('pesar')
/** *echo* (from *echar*), mistaken for the participle *hecho*. */
const ECHO = words('echo')
/** *jamas* without its accent. */
const JAMAS = words('jamas')
/** *seguro* in every gender and number. */
const SEGURO = words('seguro segura seguros seguras')
/** Forms of *estar* in *estar seguro de que*. */
const ESTAR_FORMS = words(
  'estoy estás está estamos están estaba estabas estábamos estaban estuve estuvo estaré estará esté estés estén'
)
/**
 * Only the pronouns that make *acordarse* reflexive without doubt: with *se*, «se acordó que…» is
 * also the impersonal *acordar* ("it was agreed that"), which takes no *de*.
 */
const ACORDAR_PRONOMINAL = words('me te nos os')
/** Forms of *acordar* after a reflexive pronoun. */
const ACORDAR_FORMS = words(
  'acuerdo acuerdas acuerda acordamos acuerdan acordaba acordabas acordaban acordé acordó acordaron acuerde acuerden'
)

/**
 * The first context rules (proposal, T3). Each is narrow on purpose: a rule that offers a
 * `replacement` must be right practically every time it fires; a rule that cannot be (an accent
 * that depends on meaning, a preposition the norm only recommends) is a comment with suggestions.
 */
export const CONTEXT_RULES: readonly ContextRule[] = [
  {
    id: 'ES_HABER_A_VER',
    category: 'ortografia',
    severity: 'high',
    ref: 'dpd:haber',
    check(input) {
      const { text, tokens, i } = input
      const token = tokens[i]!
      if (!sequence(text, tokens, i, [HABER, SI])) return null
      // "vamos a haber si…", "A haber si…": only "haber" changes, to "ver".
      // "Haber si viene", "vamos haber si…": "haber" becomes "a ver".
      const afterA = endsWith(input, [A, HABER])
      if (!startsClauseOrFollows(text, tokens, afterA ? i - 1 : i, IR_FORMS)) return null
      return {
        start: token.start,
        end: token.end,
        replacement: matchCase(token.text, afterA ? 'ver' : 'a ver'),
        message: 'Es la locución «a ver» (del verbo *ver*), no el verbo *haber*.'
      }
    }
  },
  {
    id: 'ES_HECHO_AUX',
    category: 'ortografia',
    severity: 'high',
    ref: 'dpd:hecho',
    check: lastWordOf(
      [HABER_AUX, ECHO],
      'hecho',
      true,
      'Tras *haber* va el participio de *hacer*, «hecho», con hache.'
    )
  },
  {
    id: 'ES_POR_AHI',
    category: 'ortografia',
    severity: 'high',
    ref: 'dpd:ahí',
    check(input) {
      const { text, tokens, i } = input
      const token = tokens[i]!
      if (!endsWith(input, [POR, HAY]) || sequence(text, tokens, i, [HAY, QUE])) return null
      return {
        start: token.start,
        end: token.end,
        replacement: matchCase(token.text, 'ahí'),
        message: 'Es el adverbio de lugar «ahí»: «por ahí».'
      }
    }
  },
  {
    id: 'ES_INTERROGATIVE_ACCENT',
    category: 'ortografia',
    severity: 'medium',
    ref: 'dpd:tilde',
    check(input) {
      const { text, tokens, i } = input
      const token = tokens[i]!
      const span = { start: token.start, end: token.end }
      const accented = INTERROGATIVES.get(token.norm)
      if (accented && afterOpeningMark(text, tokens, i)) {
        return {
          ...span,
          suggestions: [matchCase(token.text, accented)],
          message: 'Si es una pregunta o exclamación directa, el interrogativo lleva tilde.'
        }
      }
      // "¿Por que…?"
      if (endsWith(input, [POR, QUE]) && afterOpeningMark(text, tokens, i - 1, '¿')) {
        return { ...span, suggestions: ['qué'], message: 'En una pregunta directa se escribe «por qué».' }
      }
      // "¿Porque…?"
      if (token.norm === 'porque' && afterOpeningMark(text, tokens, i, '¿')) {
        return {
          ...span,
          suggestions: [matchCase(token.text, 'por qué')],
          message: 'En una pregunta directa se escribe «por qué», separado y con tilde.'
        }
      }
      return null
    }
  },
  {
    id: 'ES_DEQUEISMO',
    category: 'gramatica',
    severity: 'high',
    ref: 'dpd:dequeísmo',
    check(input) {
      const { text, tokens, i } = input
      if (!endsWith(input, [DEQUEISMO_VERBS, DE]) || !sequence(text, tokens, i, [DE, QUE])) return null
      const de = tokens[i]!
      const que = tokens[i + 1]!
      return {
        start: de.start,
        end: que.end,
        replacement: matchCase(de.text, que.text),
        message: `Dequeísmo: «${tokens[i - 1]!.text} que», sin «de».`
      }
    }
  },
  {
    id: 'ES_QUEISMO_DARSE_CUENTA',
    category: 'gramatica',
    severity: 'high',
    ref: 'dpd:cuenta',
    check: lastWordOf([DAR_FORMS, CUENTA, QUE], 'de que', true, 'Queísmo: se dice «darse cuenta de que».')
  },
  {
    id: 'ES_QUEISMO_A_PESAR',
    category: 'gramatica',
    severity: 'high',
    ref: 'dpd:pesar',
    check: lastWordOf([A, PESAR, QUE], 'de que', true, 'Queísmo: se dice «a pesar de que».')
  },
  {
    id: 'ES_QUEISMO_SEGURO',
    category: 'gramatica',
    severity: 'medium',
    ref: 'dpd:seguro',
    check: lastWordOf(
      [ESTAR_FORMS, SEGURO, QUE],
      'de que',
      false,
      'En la lengua cuidada se mantiene la preposición: «seguro de que».'
    )
  },
  {
    id: 'ES_QUEISMO_ACORDARSE',
    category: 'gramatica',
    severity: 'medium',
    ref: 'dpd:acordar(se)',
    check: lastWordOf(
      [ACORDAR_PRONOMINAL, ACORDAR_FORMS, QUE],
      'de que',
      false,
      'Con el sentido de «recordar», se dice «acordarse de que».'
    )
  },
  {
    id: 'ES_JAMAS',
    category: 'ortografia',
    severity: 'high',
    ref: 'dpd:tilde',
    check: lastWordOf(
      [JAMAS],
      'jamás',
      true,
      'El adverbio es «jamás», con tilde; «jamas» es una forma del verbo *jamar*.'
    )
  }
]
