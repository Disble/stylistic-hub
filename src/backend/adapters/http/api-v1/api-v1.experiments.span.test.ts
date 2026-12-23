import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { useApiV1 } from './__tests__/harness'

/** The problem an experiment starts from, invented. */
const PROBLEM = { suggestionId: 's-1', analysisId: 'a-1', chunkId: 'c-1', part: 0 }

/** The estimate a plan stores. */
const ESTIMATE = { cost: 0.2, tokens: 900, requests: 3 }

describe('API v1 experiments, a test of one recorded model step', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  /** One experiment with a test of parts and a finished test of one recorded step. */
  async function planned() {
    const context = await setup()
    const experiment = context.experimentRepository.create({
      id: randomUUID(),
      name: 'Perfil',
      problem: PROBLEM
    })
    const part = context.experimentRepository.addTest({
      id: randomUUID(),
      experimentId: experiment.id,
      analysisId: 'a-1',
      parts: [{ chunkId: 'c-1', part: 0 }],
      edits: [],
      watchedSuggestionId: null,
      estimate: ESTIMATE
    })
    const span = context.experimentRepository.addTest({
      id: randomUUID(),
      experimentId: experiment.id,
      analysisId: '',
      parts: [],
      spanId: 'm-1',
      edits: [{ pass: 'profile-update', old: 'a', new: 'b' }],
      watchedSuggestionId: null,
      estimate: { cost: 0.5, tokens: 120, requests: 1 }
    })
    context.experimentRepository.start(span.id)
    context.experimentRepository.finish(span.id, {
      parts: [],
      cost: 0.01,
      tokens: 35,
      requests: 1,
      span: {
        spanId: 'm-1',
        step: 'profile-update',
        before: { profileMarkdown: '# Uno', changeSummary: 'Uno.' },
        after: { profileMarkdown: '# Otro', changeSummary: 'Cambiado.' },
        provenance: {
          recorded: { provider: 'anthropic', model: 'claude-x', fastTier: false, promptVersion: 'v1' },
          replay: { provider: 'opencode-go', model: 'm', fastTier: true, promptVersion: 'v2' }
        }
      }
    })
    return { ...context, experiment, part, span }
  }

  it('answers a test of one recorded step with its span and the answers before and after, and no verdict', async () => {
    const { send, experiment, part, span } = await planned()

    const body = (await (await send('GET', `/experiments/${experiment.id}`)).json()) as {
      tests: Record<string, unknown>[]
    }
    const found = body.tests.find(({ id }) => id === span.id)
    const kept = body.tests.find(({ id }) => id === part.id)

    expect(found).toMatchObject({
      spanId: 'm-1',
      parts: [],
      state: 'done',
      result: {
        parts: [],
        span: {
          spanId: 'm-1',
          step: 'profile-update',
          before: { profileMarkdown: '# Uno', changeSummary: 'Uno.' },
          after: { profileMarkdown: '# Otro', changeSummary: 'Cambiado.' },
          provenance: {
            recorded: { provider: 'anthropic', model: 'claude-x', fastTier: false, promptVersion: 'v1' },
            replay: { provider: 'opencode-go', model: 'm', fastTier: true, promptVersion: 'v2' }
          }
        }
      }
    })
    // No verdict: the two answers, the step and each side's model, nothing that grades them.
    expect(Object.keys((found?.result as { span: object }).span)).toEqual([
      'spanId',
      'step',
      'before',
      'after',
      'provenance'
    ])
    // A test of parts answers as before: no span id and no span in its result.
    expect(kept).not.toHaveProperty('spanId')
    expect(kept?.result).toBeNull()
  })
})
