/** What the lexical layer needs from a Hunspell engine. nspell today; swappable behind this type. */
export interface SpellEngine {
  correct(word: string): boolean
  suggest(word: string): string[]
}
