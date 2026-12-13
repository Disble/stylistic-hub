import type { StaticFindingCategory } from '../../ports/static-checker'

/**
 * The only LanguageTool rules that run (`enabledOnly`). They were measured on the writer's novel on
 * 2026-12-13: 520 judged matches over 109 rules. Each kept rule scored at least 90% precision over at
 * least 3 matches, or is a one- or two-match diacritic or spelling rule judged 100%. QUEISMO (62/62)
 * and MORFOLOGIK_RULE_ES (filtered per S6) are measured separately.
 *
 * Excluded for low precision on fiction: UPPERCASE_SENTENCE_START, WHITESPACE_RULE, ONOMATOPEYAS, the
 * optional-comma rules, QUE_TILDE1/2, AGREEMENT_POSTPONED_ADJ and others. TU_TILDE, PORQUE and AUN2
 * (87-92%) are left out on purpose.
 *
 * The detail is in docs/measurements or odd/tasks/static-checks.md L25.
 */
export const ALLOWLIST: readonly string[] = [
  'QUEISMO',
  'MORFOLOGIK_RULE_ES',
  'HACIA_NO_TILDE',
  'PREP_VERB',
  'DETRAS_PX',
  'ENSERIO',
  'SI',
  'ORDENES',
  'ESTAS_TILDE',
  'SE_CREO2',
  'DIACRITICS_OTHERS',
  'ESTA_TILDE',
  'COMMA_PARENTHESIS_WHITESPACE',
  'ESTE_TILDE',
  'DET_FEM_NOM_FEM',
  'CUAL_SIN_TILDE',
  'FRIO',
  'SI_QUIERA',
  'Y_E_O_U',
  'FUTURO_SUBJ_IND',
  'DIACRITICS_VERB_N_ADJ',
  'JUNTO_A',
  'MAS',
  'CONTRACCIONES',
  'COMA_SUJETO_PREDICADO',
  'TU_SIN_TILDE',
  'DIACRITICS_00',
  'SERA',
  'ESTE_ESE_AQUEL_NOTILDE',
  'DIACRITICS_03',
  'DIACRITICS_02',
  'COLERA',
  'PASO',
  'HACIA_TILDE',
  'IRA_TILDE',
  'SE_CREO',
  'UNUSUAL_WITHOUT_ACCENT',
  'HAZ_HAS',
  'AUNQUE',
  'EN_BASE_A'
]

/** The speller's rule: the only one whose matches pass the unknown-word filter (S6, L24). */
export const SPELLER_RULE = 'MORFOLOGIK_RULE_ES'

/** The language of every check. */
export const LANGUAGE = 'es'

/** How often the server is asked whether it is up, in milliseconds. */
export const POLL_INTERVAL_MS = 250

/** How long a first check waits for the server to start (a cold start takes about 2 s). */
export const READY_TIMEOUT_MS = 15_000

/** How long one readiness question may take. */
export const POLL_TIMEOUT_MS = 2_000

/** How long one check may take. */
export const CHECK_TIMEOUT_MS = 20_000

/** After a server that did not become ready, how long the next checks go without it instead of waiting again. */
export const UNAVAILABLE_PAUSE_MS = 60_000

/** The hub category of each LanguageTool category id; an id not listed falls to `CATEGORY_BY_LT_ISSUE_TYPE`. */
export const CATEGORY_BY_LT_CATEGORY: Readonly<Record<string, StaticFindingCategory>> = {
  TYPOS: 'ortografia',
  DIACRITICS: 'ortografia',
  CASING: 'ortografia',
  GRAMMAR: 'gramatica',
  PUNCTUATION: 'puntuacion',
  TYPOGRAPHY: 'tipografia',
  CONFUSED_WORDS: 'lexico',
  SEMANTICS: 'lexico',
  STYLE: 'estilo',
  REDUNDANCY: 'estilo'
}

/** The hub category of each LanguageTool `issueType`. */
export const CATEGORY_BY_LT_ISSUE_TYPE: Readonly<Record<string, StaticFindingCategory>> = {
  misspelling: 'ortografia',
  grammar: 'gramatica',
  typographical: 'tipografia',
  whitespace: 'tipografia',
  style: 'estilo',
  duplication: 'estilo'
}

/** The category of a match whose category id and issue type are in neither table. */
export const FALLBACK_CATEGORY: StaticFindingCategory = 'gramatica'
