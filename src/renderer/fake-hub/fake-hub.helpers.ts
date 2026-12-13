import type { ProfileProposal, ProposalProgress, ProposeOptions } from '../../shared/bridge'

/**
 * A proposal a test moves by hand: `propose` stays pending, `report` sends the progress the main process would
 * forward, and `finish` or `fail` ends it. Pass `propose` as the `profiles.propose` override of `fakeHub`.
 */
export function proposalGate() {
  let options: ProposeOptions | undefined
  let settle: { resolve(result: ProfileProposal): void; reject(reason: unknown): void } | undefined
  return {
    propose: (_id: string, _markdown: string, _request: string, given?: ProposeOptions) => {
      options = given
      return new Promise<ProfileProposal>((resolve, reject) => {
        settle = { resolve, reject }
      })
    },
    report: (progress: ProposalProgress) => options?.onProgress?.(progress),
    finish: (result: ProfileProposal) => settle?.resolve(result),
    fail: (reason: unknown) => settle?.reject(reason)
  }
}
