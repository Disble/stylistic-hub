import type { ProfileProposal, ProposalCapabilities } from '../../../shared/bridge'

/** What reading a proposal stream came to. */
export interface StreamOutcome {
  result?: ProfileProposal
  /** The server's own account of why the proposal failed. */
  problem?: string
}

/** What the hub server's proposal can do: whether it streams, and whether it takes images. */
export interface ServerCapabilities extends ProposalCapabilities {
  stream: boolean
}
