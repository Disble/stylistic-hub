/** Options of the style layer: echoes and what they skip. */
export interface StyleOptions {
  /** Content words within which a repeated stem is an echo. Default 30. */
  echoWindow?: number
  /** Minimum length of a word checked for echoes. Default 5. */
  echoMinLength?: number
  /**
   * Words never reported as echoes, compared in NFC lower case (word-smith's "Never mark"). Also
   * the place for a writer's deliberate leitmotifs.
   */
  neverMark?: Iterable<string>
}
