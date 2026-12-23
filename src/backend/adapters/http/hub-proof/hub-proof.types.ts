/** What the proof route needs: the plugin modules it answers for and how their proof is made. */
export interface HubProofOptions {
  /** The ids of the plugin modules; any other id is unknown to this route. */
  plugins: readonly string[]
  /** A module's own token, derived from the hub token. */
  moduleToken: (id: string) => string
  /** The proof of a module token for a nonce (src/shared/signing/hub-proof), passed in by the entry. */
  proof: (moduleToken: string, nonce: string) => string
}
