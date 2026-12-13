import nspell from 'nspell'
import { ES_EC_AFF, ES_EC_DIC } from './es-ec.generated.js'
import type { SpellEngine } from './dictionary.types.js'

/**
 * Loads the embedded RLA-ES es_EC dictionary into a new nspell instance (about 0.7 s and 75 MB of
 * heap). Call it once per process and share the result: linters only read it, and each keeps its
 * own word list beside it.
 */
export function loadSpanishDictionary(): SpellEngine {
  return nspell(ES_EC_AFF, ES_EC_DIC)
}
