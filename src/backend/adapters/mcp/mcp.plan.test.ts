import { describe, expect, it } from 'vitest'
import { rpc, stubExperiments } from './__tests__/mcp-harness'

/** What the endpoint puts before the issues of a refused tool call. */
const PREFIX = 'Input validation error: Invalid arguments for tool test_plan: '

describe('createObservabilityMcp, the exact errors of a malformed part plan', () => {
  it.each([
    [
      'no analysis id',
      { experimentId: 'e1', parts: 'all' },
      'analysisId: Invalid input: expected string, received undefined'
    ],
    ['no parts', { experimentId: 'e1', analysisId: 'a1' }, 'parts: Invalid input'],
    [
      'neither an analysis id nor parts',
      { experimentId: 'e1' },
      'analysisId: Invalid input: expected string, received undefined, parts: Invalid input'
    ],
    [
      'a part edit with no pass',
      { experimentId: 'e1', analysisId: 'a1', parts: 'all', edits: [{ old: 'a', new: 'b' }] },
      'edits.0.pass: Invalid option: expected one of "instructions"|"correction"'
    ]
  ])('answers the baseline text for %s, and plans nothing', async (_case, args, message) => {
    const { mcp, service } = stubExperiments()

    const { status, message: answer } = await rpc(mcp, 'tools/call', {
      name: 'test_plan',
      arguments: args
    })

    expect(status).toBe(200)
    expect(answer.result.content[0]?.text).toBe(PREFIX + message)
    expect(service.plan).not.toHaveBeenCalled()
  })
})
