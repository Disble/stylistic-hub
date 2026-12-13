/** Options of the lexical layer: the writer's words, names, acronyms and suggestions. */
export interface LexicalOptions {
  /**
   * Words the writer accepts (names of characters, invented terms). Compared in NFC lower case, so
   * "Kirito" also accepts "KIRITO" and "kirito". The hub fills it from the writer's word list.
   */
  userWords?: Iterable<string>
  /**
   * Unknown capitalized words that do not start a sentence are probably names. `report` (default)
   * flags them as `SPELL_UNKNOWN_NAME`, a low-severity comment; `skip` ignores them.
   */
  names?: 'report' | 'skip'
  /** Unknown all-caps words of at most this many letters are taken as acronyms and skipped. Default 5. */
  maxAcronymLength?: number
  /** Suggestions kept per unknown word. Default 5. */
  maxSuggestions?: number
}
