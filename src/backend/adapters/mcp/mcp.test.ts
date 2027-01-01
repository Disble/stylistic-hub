import { describe, expect, it } from 'vitest'
import {
  answer,
  EXPERIMENT_READS,
  EXPERIMENT_WRITES,
  INITIALIZE,
  KNOWN,
  rpc,
  STEP,
  stubExperiments,
  stubService,
  TOOLS,
  UNATTACHED,
  UNATTACHED_TEXT,
  UNKNOWN
} from './__tests__/mcp-harness'

describe('createObservabilityMcp', () => {
  it('initializes with no session', async () => {
    const { mcp } = stubService()

    const { status, message } = await rpc(mcp, 'initialize', INITIALIZE)

    expect(status).toBe(200)
    expect(message.result.serverInfo.name).toBe('stylistic-hub-observability')
    expect(message.result.capabilities).toHaveProperty('tools')
  })

  it('lists one read-only tool per operation of the service, each described', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/list')

    const tools = message.result.tools
    expect(tools.map((tool) => tool.name).sort()).toEqual([...TOOLS].sort())
    for (const tool of tools) {
      expect(tool.description.length).toBeGreaterThan(30)
      expect(tool.annotations.readOnlyHint).toBe(true)
    }
    expect(Object.keys(tools.find((tool) => tool.name === 'requests')?.inputSchema.properties ?? {})).toEqual(
      expect.arrayContaining(['from', 'to', 'step', 'model', 'search', 'sort', 'limit', 'offset'])
    )
  })

  it('lists the reads in order, then the analysis and its texts', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/list')

    expect(message.result.tools.map((tool) => tool.name)).toEqual(TOOLS)
  })

  it("answers the routes' own JSON as text, with the arguments checked and split as the routes do", async () => {
    const { mcp, service } = stubService()

    const totals = await rpc(mcp, 'tools/call', { name: 'totals', arguments: { step: 'correction' } })
    const breakdown = await rpc(mcp, 'tools/call', { name: 'breakdown', arguments: { by: 'model' } })
    await rpc(mcp, 'tools/call', { name: 'analyses', arguments: { analysis: 'latest' } })
    await rpc(mcp, 'tools/call', {
      name: 'requests',
      arguments: { sort: 'duration', limit: 5, model: 'm-big' }
    })

    expect(JSON.parse(totals.message.result.content[0]?.text ?? '')).toEqual({ requests: 3 })
    expect(JSON.parse(breakdown.message.result.content[0]?.text ?? '')).toEqual({ rows: [{ key: 'm-big' }] })
    expect(service.totals).toHaveBeenCalledWith({ step: 'correction' })
    expect(service.analyses).toHaveBeenCalledWith(
      { analysis: 'latest' },
      { search: undefined },
      { limit: 50, offset: 0 }
    )
    expect(service.breakdown).toHaveBeenCalledWith({}, 'model')
    expect(service.requests).toHaveBeenCalledWith(
      { model: 'm-big' },
      { minDurationMs: undefined, minRejected: undefined, search: undefined, sort: 'duration' },
      { limit: 5, offset: 0 }
    )
  })

  it('answers one analysis with the length of each long text in place of the text, so it fits an agent', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/call', { name: 'analysis', arguments: { analysisId: KNOWN } })

    expect(JSON.parse(message.result.content[0]?.text ?? '')).toEqual({
      analysisId: KNOWN,
      spans: [
        { id: 'span-1', step: 'correction', textLengths: { system: 12, input: 21, output: 2 } },
        { id: 'span-2', step: 'save', textLengths: { system: 0, input: 0, output: 0 } }
      ],
      suggestions: [{ id: 's-1' }]
    })
  })

  it.each(['system', 'input', 'output'] as const)(
    'answers the %s of one step as it was, plain text',
    async (text) => {
      const { mcp } = stubService()

      const { message } = await rpc(mcp, 'tools/call', {
        name: 'text',
        arguments: { analysisId: KNOWN, spanId: 'span-1', text }
      })

      expect(message.result.isError).toBeFalsy()
      expect(message.result.content[0]?.text).toBe(STEP[text])
    }
  )

  it('answers an empty text for a text the step does not keep', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'text',
      arguments: { analysisId: KNOWN, spanId: 'span-2', text: 'system' }
    })

    expect(message.result.isError).toBeFalsy()
    expect(message.result.content[0]?.text).toBe('')
  })

  it('answers a tool error for a step or an analysis nothing was recorded for', async () => {
    const { mcp } = stubService()

    const noStep = await rpc(mcp, 'tools/call', {
      name: 'text',
      arguments: { analysisId: KNOWN, spanId: 'span-9', text: 'input' }
    })
    const noAnalysis = await rpc(mcp, 'tools/call', {
      name: 'text',
      arguments: { analysisId: UNKNOWN, spanId: 'span-1', text: 'input' }
    })

    expect(noStep.message.result.isError).toBe(true)
    expect(noStep.message.result.content[0]?.text).toContain('No step span-9')
    expect(noAnalysis.message.result.isError).toBe(true)
    expect(noAnalysis.message.result.content[0]?.text).toContain(`No analysis ${UNKNOWN}`)
  })

  it('answers one analysis, and a tool error for one nothing recorded', async () => {
    const { mcp } = stubService()

    const known = await rpc(mcp, 'tools/call', { name: 'analysis', arguments: { analysisId: KNOWN } })
    const unknown = await rpc(mcp, 'tools/call', { name: 'analysis', arguments: { analysisId: UNKNOWN } })

    expect(known.message.result.isError).toBeFalsy()
    expect(unknown.status).toBe(200)
    expect(unknown.message.result.isError).toBe(true)
    expect(unknown.message.result.content[0]?.text ?? '').toContain(`No analysis ${UNKNOWN}`)
  })

  it.each([
    ['an unknown dimension', 'breakdown', { by: 'color' }],
    ['a limit over 200', 'analyses', { limit: 500 }],
    ['an instant with no offset', 'totals', { from: '2026-12-10' }],
    ['no dimension', 'breakdown', {}],
    ['an id that is no UUID', 'analysis', { analysisId: 'known' }]
  ])('answers an MCP error, not a 500, for %s', async (_name, name, args) => {
    const { mcp, service } = stubService()

    const { status, message } = await rpc(mcp, 'tools/call', { name, arguments: args })

    expect(status).toBe(200)
    expect(message.error ?? message.result.isError).toBeTruthy()
    expect(service.breakdown).not.toHaveBeenCalled()
    expect(service.analyses).not.toHaveBeenCalled()
    expect(service.totals).not.toHaveBeenCalled()
  })

  it('refuses to open a stream or a session: GET and DELETE are not allowed', async () => {
    const { mcp } = stubService()

    for (const method of ['GET', 'DELETE']) {
      const response = await mcp(new Request('https://localhost:3000/api/v1/observability/mcp', { method }))
      expect(response.status).toBe(405)
    }
  })

  it.each([
    ['totals', {}],
    ['breakdown', { by: 'step' }],
    ['series', {}],
    ['analyses', { search: 'text' }],
    ['requests', {}],
    ['suggestions', { decision: 'none' }],
    ['analysis', { analysisId: KNOWN }]
  ])('answers the %s tool with valid arguments', async (name, args) => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/call', { name, arguments: args })

    expect(message.result.isError).toBeFalsy()
    expect(() => JSON.parse(message.result.content[0]?.text ?? '')).not.toThrow()
  })

  it('answers a tool error, with the text of what was thrown, when the service fails', async () => {
    const { mcp, service } = stubService()
    service.totals.mockRejectedValueOnce('the file is gone')
    service.series.mockRejectedValueOnce(new Error('disk full'))

    const plain = await rpc(mcp, 'tools/call', { name: 'totals', arguments: {} })
    const error = await rpc(mcp, 'tools/call', { name: 'series', arguments: {} })

    expect([plain.message.result.isError, plain.message.result.content[0]?.text]).toEqual([
      true,
      'the file is gone'
    ])
    expect(error.message.result.content[0]?.text).toBe('disk full')
  })
})

describe('createObservabilityMcp with experiments', () => {
  it('offers only the eight tools of the record while the experiments switch is off', async () => {
    const { mcp } = stubExperiments(() => false)

    const { message } = await rpc(mcp, 'tools/list')

    expect(message.result.tools.map((tool) => tool.name).sort()).toEqual([...TOOLS].sort())
  })

  it('reads the switch for each request, so turning it on adds the experiment tools and off takes them away', async () => {
    let on = false
    const { mcp } = stubExperiments(() => on)
    const names = async () =>
      (await rpc(mcp, 'tools/list')).message.result.tools.map((tool) => tool.name).sort()

    const before = await names()
    on = true
    const during = await names()
    on = false
    const after = await names()

    expect(before).toEqual([...TOOLS].sort())
    expect(during).toEqual([...TOOLS, ...EXPERIMENT_READS, ...EXPERIMENT_WRITES].sort())
    expect(after).toEqual(before)
  })

  it('refuses a call to a write tool while the switch is off, and runs nothing', async () => {
    const { mcp, service } = stubExperiments(() => false)

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'test_plan',
      arguments: { experimentId: 'e1', analysisId: 'a1', parts: 'all' }
    })

    expect(JSON.stringify(message)).toMatch(/not found|unknown|error/i)
    expect(service.plan).not.toHaveBeenCalled()
  })

  it('offers the experiment tools beside the eight of the record, the seven that change something with no read-only hint', async () => {
    const { mcp } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/list')

    const tools = message.result.tools
    expect(tools.map((tool) => tool.name).sort()).toEqual(
      [...TOOLS, ...EXPERIMENT_READS, ...EXPERIMENT_WRITES].sort()
    )
    for (const tool of tools) expect(tool.description.length).toBeGreaterThan(30)
    for (const name of EXPERIMENT_READS)
      expect(tools.find((tool) => tool.name === name)?.annotations.readOnlyHint).toBe(true)
    for (const name of EXPERIMENT_WRITES)
      expect(tools.find((tool) => tool.name === name)?.annotations?.readOnlyHint).toBeUndefined()
  })

  it('describes the plan as launching nothing, and says the user confirms in the hub and the agent reads the outcome', async () => {
    const { mcp } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/list')

    const description = (name: string) => message.result.tools.find((tool) => tool.name === name)?.description
    expect(description('test_plan')).toContain('launches nothing')
    expect(description('test_plan')).toContain('cost')
    expect(description('test_plan')).toContain('`spanId`')
    expect(description('test_plan')).toContain('confirms in the hub')
    expect(description('test_plan')).toContain('`experiment`')
    expect(description('test_repeat')).toContain('launches nothing')
    expect(description('test_repeat')).toContain('confirms in the hub')
    expect(description('experiment')).toContain('running')
  })

  it('does not offer a tool that starts a test, and refuses a call to one', async () => {
    const { mcp, service } = stubExperiments()

    const list = await rpc(mcp, 'tools/list')
    const call = await rpc(mcp, 'tools/call', { name: 'test_run', arguments: { testId: 't1' } })

    expect(list.message.result.tools.map((tool) => tool.name)).not.toContain('test_run')
    expect(JSON.stringify(call.message)).toMatch(/not found|unknown|error/i)
    expect(service.run).not.toHaveBeenCalled()
  })

  it('keeps exactly today’s tools when no experiments service is given', async () => {
    const { mcp } = stubService()

    const { message } = await rpc(mcp, 'tools/list')

    expect(message.result.tools.map((tool) => tool.name).sort()).toEqual([...TOOLS].sort())
  })

  /** Asks the `text` tool with the arguments given. */
  const textCall = (mcp: Parameters<typeof rpc>[0], args: Record<string, unknown>) =>
    rpc(mcp, 'tools/call', { name: 'text', arguments: args })

  it('answers an unattached step’s recorded text by its span id alone while the switch is on, and keeps the attached read as before', async () => {
    const { mcp, service, canvas } = stubExperiments(() => true)

    const alone = await textCall(mcp, { spanId: UNATTACHED, text: 'input' })
    const attached = await textCall(mcp, { analysisId: KNOWN, spanId: 'span-1', text: 'input' })
    const missing = await textCall(mcp, { analysisId: UNKNOWN, spanId: 'span-1', text: 'input' })

    expect(alone.message.result.isError).toBeFalsy()
    expect(alone.message.result.content[0]?.text).toBe(UNATTACHED_TEXT.input)
    expect(service.recordedStepText).toHaveBeenCalledWith(UNATTACHED, 'input')
    expect(service.recordedStepText).toHaveBeenCalledTimes(1)
    expect(attached.message.result.content[0]?.text).toBe(STEP.input)
    expect(missing.message.result.isError).toBe(true)
    expect(missing.message.result.content[0]?.text).toContain(`No analysis ${UNKNOWN}`)
    for (const call of Object.values(service))
      if (call !== service.recordedStepText) expect(call).not.toHaveBeenCalled()
    for (const call of Object.values(canvas)) expect(call).not.toHaveBeenCalled()
  })

  it('refuses a step read by its span id alone while the switch is off or there is no experiments service, reading nothing', async () => {
    const off = stubExperiments(() => false)
    const none = stubService()
    const args = { spanId: UNATTACHED, text: 'input' }

    const refused = [await textCall(off.mcp, args), await textCall(none.mcp, args)]

    for (const answer of refused) {
      expect(answer.message.result.isError).toBe(true)
      expect(answer.message.result.content[0]?.text).toContain('experiments switch')
    }
    expect(off.service.recordedStepText).not.toHaveBeenCalled()
    expect(none.service.analysis).not.toHaveBeenCalled()
    expect(none.service.requests).not.toHaveBeenCalled()
  })

  it('answers what the experiments service refused, calling no write path', async () => {
    const { mcp, service, canvas } = stubExperiments()
    const message =
      'Step m-profile belongs to analysis a1: read it with analysisId, this spanId and the text.'
    service.recordedStepText.mockRejectedValueOnce(new Error(message))

    const refused = await textCall(mcp, { spanId: 'm-profile', text: 'input' })

    expect([refused.message.result.isError, refused.message.result.content[0]?.text]).toEqual([true, message])
    for (const name of ['open', 'setQuestion', 'plan', 'run', 'repeat'] as const)
      expect(service[name]).not.toHaveBeenCalled()
    for (const call of Object.values(canvas)) expect(call).not.toHaveBeenCalled()
  })

  it('publishes the text tool with analysisId optional beside spanId and text, and describes the switch', async () => {
    const { mcp } = stubExperiments()
    const { message } = await rpc(mcp, 'tools/list')
    const tool = message.result.tools.find((entry) => entry.name === 'text')

    expect(Object.keys(tool?.inputSchema.properties ?? {}).sort()).toEqual(['analysisId', 'spanId', 'text'])
    expect(tool?.inputSchema.properties?.['analysisId']).toMatchObject({ type: 'string', format: 'uuid' })
    expect([...(tool?.inputSchema.required ?? [])].sort()).toEqual(['spanId', 'text'])
    expect(tool?.description).toContain('`spanId` alone')
    expect(tool?.description).toContain('experiments switch')
    expect(tool?.annotations.readOnlyHint).toBe(true)
  })

  it('lists and reads experiments, answering their JSON as text', async () => {
    const { mcp, service } = stubExperiments()

    const list = await rpc(mcp, 'tools/call', { name: 'experiments', arguments: {} })
    const one = await rpc(mcp, 'tools/call', { name: 'experiment', arguments: { id: 'e1' } })
    const missing = await rpc(mcp, 'tools/call', { name: 'experiment', arguments: { id: 'nope' } })

    expect(answer(list.message.result)).toEqual([{ id: 'e1', name: 'Voseo' }])
    expect(answer(one.message.result)).toEqual({
      id: 'e1',
      name: 'Voseo',
      tests: [{ id: 't1', state: 'planned' }]
    })
    expect(service.get).toHaveBeenCalledWith('e1')
    expect(missing.message.result.isError).toBe(true)
    expect(missing.message.result.content[0]?.text).toBe('No experiment nope.')
  })

  it('opens an experiment, with or without a suggestion', async () => {
    const { mcp, service } = stubExperiments()

    const plain = await rpc(mcp, 'tools/call', { name: 'experiment_open', arguments: { name: 'Voseo' } })
    await rpc(mcp, 'tools/call', {
      name: 'experiment_open',
      arguments: { name: 'Voseo', suggestionId: 's1' }
    })

    expect(answer(plain.message.result)).toEqual({ id: 'e1', name: 'Voseo' })
    expect(service.open).toHaveBeenNthCalledWith(1, { name: 'Voseo' })
    expect(service.open).toHaveBeenNthCalledWith(2, { name: 'Voseo', suggestionId: 's1' })
  })

  it('opens an experiment with the question the agent asks, trimmed', async () => {
    const { mcp, service } = stubExperiments()

    await rpc(mcp, 'tools/call', {
      name: 'experiment_open',
      arguments: { name: 'Voseo', question: '  Does it keep the voseo? ' }
    })

    expect(service.open).toHaveBeenCalledWith({ name: 'Voseo', question: 'Does it keep the voseo?' })
  })

  it('sets the question of an experiment the hub opened, and answers the experiment', async () => {
    const { mcp, service } = stubExperiments()

    const set = await rpc(mcp, 'tools/call', {
      name: 'experiment_question',
      arguments: { experimentId: 'e1', question: 'Why does the dash stay? ' }
    })

    expect(answer(set.message.result)).toEqual({
      id: 'e1',
      name: 'Voseo',
      question: 'Why does the dash stay?'
    })
    expect(service.setQuestion).toHaveBeenCalledWith({
      experimentId: 'e1',
      question: 'Why does the dash stay?'
    })
    expect(service.plan).not.toHaveBeenCalled()
    expect(service.run).not.toHaveBeenCalled()
  })

  it('answers a tool error for the question of an experiment that is not there', async () => {
    const { mcp } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'experiment_question',
      arguments: { experimentId: 'nope', question: 'x' }
    })

    expect(message.result.isError).toBe(true)
    expect(message.result.content[0]?.text).toBe('No experiment nope.')
  })

  it('refuses to set a question while the switch is off, and sets nothing', async () => {
    const { mcp, service } = stubExperiments(() => false)

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'experiment_question',
      arguments: { experimentId: 'e1', question: 'x' }
    })

    expect(JSON.stringify(message)).toMatch(/not found|unknown|error/i)
    expect(service.setQuestion).not.toHaveBeenCalled()
  })

  it('describes the question and the expectation, which the hub shows the user', async () => {
    const { mcp } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/list')

    const tool = (name: string) => message.result.tools.find((entry) => entry.name === name)
    expect(tool('experiment_open')?.description).toContain('`question`')
    expect(tool('experiment_question')?.description).toContain('spends nothing')
    expect(tool('test_plan')?.description).toContain('`expects`')
    expect(Object.keys(tool('experiment_open')?.inputSchema.properties ?? {})).toContain('question')
    expect(Object.keys(tool('test_plan')?.inputSchema.properties ?? {})).toContain('expects')
  })

  it('plans a test with what the agent expects of it, trimmed', async () => {
    const { mcp, service } = stubExperiments()

    await rpc(mcp, 'tools/call', {
      name: 'test_plan',
      arguments: { experimentId: 'e1', analysisId: 'a1', parts: 'all', expects: ' Fewer synonyms. ' }
    })

    expect(service.plan).toHaveBeenCalledWith({
      experimentId: 'e1',
      analysisId: 'a1',
      parts: 'all',
      expects: 'Fewer synonyms.'
    })
  })

  it('plans a test, with the parts as a list or as `all`, and answers the estimate', async () => {
    const { mcp, service } = stubExperiments()
    const edits = [{ pass: 'correction', old: 'a', new: 'b' }]

    const planned = await rpc(mcp, 'tools/call', {
      name: 'test_plan',
      arguments: {
        experimentId: 'e1',
        analysisId: 'a1',
        parts: [{ chunkId: 'c1', part: 0 }],
        edits,
        watchedSuggestionId: 's1'
      }
    })
    await rpc(mcp, 'tools/call', {
      name: 'test_plan',
      arguments: { experimentId: 'e1', analysisId: 'a1', parts: 'all' }
    })

    expect(answer(planned.message.result)).toEqual({
      id: 't1',
      state: 'planned',
      estimate: { cost: 0.4, tokens: 900, requests: 3 }
    })
    expect(service.plan).toHaveBeenNthCalledWith(1, {
      experimentId: 'e1',
      analysisId: 'a1',
      parts: [{ chunkId: 'c1', part: 0 }],
      edits,
      watchedSuggestionId: 's1'
    })
    expect(service.plan).toHaveBeenNthCalledWith(2, { experimentId: 'e1', analysisId: 'a1', parts: 'all' })
  })

  it('plans a test of one recorded model step by its span id, with edits that name no pass and what it expects', async () => {
    const { mcp, service } = stubExperiments()
    const edits = [{ old: 'a', new: 'b' }]
    const expects = ' The profile keeps the voseo. '
    const planned = await rpc(mcp, 'tools/call', {
      name: 'test_plan',
      arguments: { experimentId: 'e1', spanId: 'm-1', edits, expects }
    })

    expect(answer(planned.message.result)).toEqual({
      id: 't1',
      state: 'planned',
      estimate: { cost: 0.4, tokens: 900, requests: 3 }
    })
    const trimmed = 'The profile keeps the voseo.'
    expect(service.plan).toHaveBeenCalledWith({ experimentId: 'e1', spanId: 'm-1', edits, expects: trimmed })
  })

  it('repeats a test by its id as a planned test, and starts nothing', async () => {
    const { mcp, service } = stubExperiments()

    const repeat = await rpc(mcp, 'tools/call', { name: 'test_repeat', arguments: { testId: 't1' } })

    expect(answer(repeat.message.result)).toEqual({ id: 't2', state: 'planned' })
    expect(service.repeat).toHaveBeenCalledWith('t1')
    expect(service.run).not.toHaveBeenCalled()
  })

  it('answers a tool error, with what the service said, when it refuses', async () => {
    const { mcp, service } = stubExperiments()
    service.repeat.mockRejectedValueOnce(new Error('No test t9.'))

    const { message } = await rpc(mcp, 'tools/call', { name: 'test_repeat', arguments: { testId: 't9' } })

    expect(message.result.isError).toBe(true)
    expect(message.result.content[0]?.text).toBe('No test t9.')
  })

  const partPlan = { experimentId: 'e1', analysisId: 'a1', parts: 'all' }
  const spanPlan = { experimentId: 'e1', spanId: 'm-1' }

  it.each([
    ['an experiment with no name', 'experiment_open', {}],
    ['a plan with no parts', 'test_plan', { experimentId: 'e1', analysisId: 'a1' }],
    ['a plan with an empty list of parts', 'test_plan', { ...partPlan, parts: [] }],
    [
      'a plan with a part that is no whole number',
      'test_plan',
      { ...partPlan, parts: [{ chunkId: 'c1', part: 1.5 }] }
    ],
    ['a plan with an unknown pass', 'test_plan', { ...partPlan, edits: [{ pass: 'x', old: 'a', new: 'b' }] }],
    [
      'a plan with an edit that replaces nothing',
      'test_plan',
      { ...partPlan, edits: [{ pass: 'correction', old: '', new: 'b' }] }
    ],
    ['a repeat with no test', 'test_repeat', {}],
    ['an experiment with a blank question', 'experiment_open', { name: 'Voseo', question: '   ' }],
    ['a question with no experiment', 'experiment_question', { question: 'Why?' }],
    ['a question that is blank', 'experiment_question', { experimentId: 'e1', question: ' ' }],
    ['a plan with a blank expectation', 'test_plan', { ...partPlan, expects: '  ' }],
    ['a plan with no span id', 'test_plan', { experimentId: 'e1', spanId: '' }],
    ['a plan with both a span and parts', 'test_plan', { ...spanPlan, analysisId: 'a1', parts: 'all' }],
    ['a plan with a span and parts without an analysis', 'test_plan', { ...spanPlan, parts: 'all' }],
    ['a plan with a span and a watched suggestion', 'test_plan', { ...spanPlan, watchedSuggestionId: 's1' }],
    [
      'a plan with a span edit that names a pass',
      'test_plan',
      { ...spanPlan, edits: [{ pass: 'correction', old: 'a', new: 'b' }] }
    ],
    [
      'a plan with a part edit that names no pass',
      'test_plan',
      { ...partPlan, edits: [{ old: 'a', new: 'b' }] }
    ]
  ])('answers an MCP error, and calls nothing, for %s', async (_name, name, args) => {
    const { mcp, service } = stubExperiments()

    const { status, message } = await rpc(mcp, 'tools/call', { name, arguments: args })

    expect(status).toBe(200)
    expect(message.error ?? message.result.isError).toBeTruthy()
    for (const call of Object.values(service)) expect(call).not.toHaveBeenCalled()
  })
})
