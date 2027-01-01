import { describe, expect, it } from 'vitest'
import { answer, rpc, STEP, stubExperiments, TEST_ID, TEST_RECORD } from './__tests__/mcp-harness'

describe('the test record tool', () => {
  /** A test id the experiments stub does not know. */
  const MISSING_TEST = 'f47ac10b-58cc-4372-a567-0e02b2c3d479'

  it('reads a test’s whole record in the shape of analysis, its steps in order and every suggestion, with lengths for the long texts', async () => {
    const { mcp, service, canvas } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'test_record',
      arguments: { testId: TEST_ID }
    })

    expect(message.result.isError).toBeFalsy()
    expect(answer(message.result)).toEqual({
      analysisId: TEST_ID,
      status: null,
      documentKey: 'doc-1',
      documentTitle: null,
      spans: [
        { id: 'span-1', step: 'correction', textLengths: { system: 12, input: 21, output: 2 } },
        { id: 'span-2', step: 'save', textLengths: { system: 0, input: 0, output: 0 } }
      ],
      suggestions: TEST_RECORD.suggestions
    })
    expect(service.record).toHaveBeenCalledWith(TEST_ID)
    expect(service.record).toHaveBeenCalledTimes(1)
    for (const name of [
      'open',
      'list',
      'get',
      'setQuestion',
      'plan',
      'run',
      'repeat',
      'recordedStepText'
    ] as const)
      expect(service[name]).not.toHaveBeenCalled()
    for (const call of Object.values(canvas)) expect(call).not.toHaveBeenCalled()
  })

  it.each(['system', 'input', 'output'] as const)(
    'reads the %s of one step of a test as plain text, one at a time',
    async (text) => {
      const { mcp, service } = stubExperiments()

      const { message } = await rpc(mcp, 'tools/call', {
        name: 'test_record',
        arguments: { testId: TEST_ID, spanId: 'span-1', text }
      })

      expect(message.result.isError).toBeFalsy()
      expect(message.result.content[0]?.text).toBe(STEP[text])
      expect(service.record).toHaveBeenCalledWith(TEST_ID)
    }
  )

  it('answers what the record holds for a test that has not run, one still running and a failed one with a partial record', async () => {
    const { mcp, service } = stubExperiments()
    const firstSpan = { id: 'span-run', step: 'correction', system: 'sys', input: 'in', output: null }
    service.record
      .mockResolvedValueOnce({ analysisId: TEST_ID, documentKey: null, spans: [], suggestions: [] })
      .mockResolvedValueOnce({
        analysisId: TEST_ID,
        documentKey: 'doc-1',
        spans: [firstSpan],
        suggestions: []
      })
      .mockResolvedValueOnce({
        analysisId: TEST_ID,
        documentKey: 'doc-1',
        spans: [STEP],
        suggestions: TEST_RECORD.suggestions.slice(0, 1)
      })
    const read = () => rpc(mcp, 'tools/call', { name: 'test_record', arguments: { testId: TEST_ID } })

    const planned = await read()
    const running = await read()
    const failed = await read()

    expect(answer(planned.message.result)).toEqual({
      analysisId: TEST_ID,
      status: null,
      documentKey: null,
      documentTitle: null,
      spans: [],
      suggestions: []
    })
    expect(answer(running.message.result)).toMatchObject({
      analysisId: TEST_ID,
      status: null,
      spans: [{ id: 'span-run', textLengths: { system: 3, input: 2, output: 0 } }],
      suggestions: []
    })
    expect(answer(failed.message.result)).toMatchObject({
      analysisId: TEST_ID,
      status: null,
      spans: [{ id: 'span-1', textLengths: { system: 12, input: 21, output: 2 } }],
      suggestions: TEST_RECORD.suggestions.slice(0, 1)
    })
  })

  it('answers a tool error for an unknown test, an unknown step and a step of another test', async () => {
    const { mcp } = stubExperiments()
    const call = (args: Record<string, unknown>) =>
      rpc(mcp, 'tools/call', { name: 'test_record', arguments: args })

    const unknown = await call({ testId: MISSING_TEST })
    const noStep = await call({ testId: TEST_ID, spanId: 'span-9', text: 'input' })
    const otherTest = await call({ testId: TEST_ID, spanId: 'span-other', text: 'input' })

    expect(unknown.message.result.isError).toBe(true)
    expect(unknown.message.result.content[0]?.text).toBe(`No test ${MISSING_TEST}.`)
    expect(noStep.message.result.isError).toBe(true)
    expect(noStep.message.result.content[0]?.text).toBe(`No step span-9 in test ${TEST_ID}.`)
    expect(otherTest.message.result.isError).toBe(true)
    expect(otherTest.message.result.content[0]?.text).toBe(`No step span-other in test ${TEST_ID}.`)
  })

  it('offers the test record only while the experiments switch is on, and reads nothing when off', async () => {
    const off = stubExperiments(() => false)

    const refused = await rpc(off.mcp, 'tools/call', {
      name: 'test_record',
      arguments: { testId: TEST_ID }
    })

    expect(JSON.stringify(refused.message)).toMatch(/not found|unknown|error/i)
    expect(off.service.record).not.toHaveBeenCalled()
  })

  it.each([
    ['no test id', {}],
    ['a test id that is no UUID', { testId: 'not-an-id' }],
    ['a span without a text', { testId: TEST_ID, spanId: 'span-1' }],
    ['a text without a span', { testId: TEST_ID, text: 'input' }]
  ])('answers an MCP error, reading nothing, for %s', async (_name, args) => {
    const { mcp, service } = stubExperiments()

    const { status, message } = await rpc(mcp, 'tools/call', { name: 'test_record', arguments: args })

    expect(status).toBe(200)
    expect(message.error ?? message.result.isError).toBeTruthy()
    expect(service.record).not.toHaveBeenCalled()
  })

  it('describes when to use the test record, and points experiment to it for the whole record', async () => {
    const { mcp } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/list')

    const tool = (name: string) => message.result.tools.find((entry) => entry.name === name)
    expect(tool('test_record')?.description).toContain('textLengths')
    expect(tool('test_record')?.description).toContain('`spanId`')
    expect(tool('test_record')?.description).toContain('spends nothing')
    expect(tool('experiment')?.description).toContain('`test_record`')
  })
})
