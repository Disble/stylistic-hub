/** The model whose fast tier the switch speaks of. */
export interface FastModeSectionProps {
  /** The chosen model as `provider/id`; a different one asks the server again. */
  model: string | undefined
}
