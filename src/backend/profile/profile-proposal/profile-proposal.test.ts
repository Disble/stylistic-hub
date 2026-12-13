import { describe, expect, it } from 'vitest'
import { PIPELINE_STEP, stepById } from '../../pipeline/pipeline-catalog'
import type { LlmPort, StructuredCallInput } from '../../ports/llm'
import { createProfileProposer } from './profile-proposal'

/** A proposer over a document that exists and a model that answers every call, recording each call. */
function setup() {
  const calls: StructuredCallInput<unknown>[] = []
  const llm: LlmPort = {
    structuredCall: (async (input: StructuredCallInput<unknown>) => {
      calls.push(input)
      return { profileMarkdown: '# Perfil', changeSummary: 'Hecho.' }
    }) as LlmPort['structuredCall'],
    imageSupport: async () => ({ supported: true, model: undefined })
  }
  const proposer = createProfileProposer({
    documents: { get: () => ({}) as never },
    llm,
    readiness: async () => ({ ready: true })
  })
  return { proposer, calls }
}

describe('createProfileProposer', () => {
  it('asks the model under the profile chat step, which uses a model', async () => {
    const { proposer, calls } = setup()

    const proposal = await proposer.propose('doc', { markdown: '# Perfil', request: 'Añade voseo.' })

    expect(proposal).toEqual({ markdown: '# Perfil', summary: 'Hecho.' })
    expect(calls.map((call) => call.step)).toEqual([PIPELINE_STEP.profileChat])
    expect(stepById(calls[0]?.step ?? '')?.usesModel).toBe(true)
  })
})
