import { describe, expect, it } from 'vitest'
import { answer, rpc, stubExperiments } from './__tests__/mcp-harness'

describe('the canvas tools', () => {
  /** A requirements card, as the agent gives it. */
  const REQUIREMENTS = {
    kind: 'requirements',
    data: { items: [{ text: 'No lowercase after a dialogue dash', met: false }] }
  }

  it('reads the cards of an experiment with the user’s choices, as JSON text', async () => {
    const { mcp, canvas } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/call', { name: 'canvas', arguments: { experimentId: 'e1' } })

    expect(answer(message.result)).toEqual([{ id: 'c1', kind: 'choose_one', choice: 'Today' }])
    expect(canvas.cards).toHaveBeenCalledWith('e1')
  })

  it('places a card of a kind by name with its data and, optionally, its place', async () => {
    const { mcp, canvas } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'canvas_place',
      arguments: { experimentId: 'e1', x: 10, y: 20, content: REQUIREMENTS }
    })

    expect(answer(message.result)).toEqual({ id: 'c2', kind: 'requirements' })
    expect(canvas.place).toHaveBeenCalledWith({ experimentId: 'e1', x: 10, y: 20, content: REQUIREMENTS })
  })

  it('places a view the agent built, from a title and an HTML document', async () => {
    const { mcp, canvas } = stubExperiments()
    const content = { kind: 'built', data: { title: 'Accepted lost', html: '<p>4 of 18</p>' } }

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'canvas_place',
      arguments: { experimentId: 'e1', content }
    })

    expect(message.result.isError).toBeFalsy()
    expect(canvas.place).toHaveBeenCalledWith({ experimentId: 'e1', content })
  })

  it('refuses a built view whose document is over 100,000 characters, but takes one at the limit', async () => {
    const { mcp, canvas } = stubExperiments()
    const built = (html: string) => ({ kind: 'built', data: { title: 'Big', html } })

    const over = await rpc(mcp, 'tools/call', {
      name: 'canvas_place',
      arguments: { experimentId: 'e1', content: built('x'.repeat(100_001)) }
    })
    const overChange = await rpc(mcp, 'tools/call', {
      name: 'canvas_change',
      arguments: { cardId: 'c2', content: built('x'.repeat(100_001)) }
    })
    const atLimit = await rpc(mcp, 'tools/call', {
      name: 'canvas_place',
      arguments: { experimentId: 'e1', content: built('x'.repeat(100_000)) }
    })

    expect(over.message.error ?? over.message.result.isError).toBeTruthy()
    expect(overChange.message.error ?? overChange.message.result.isError).toBeTruthy()
    expect(atLimit.message.result.isError).toBeFalsy()
    expect(canvas.place).toHaveBeenCalledOnce()
    expect(canvas.change).not.toHaveBeenCalled()
  })

  it('changes a card’s place and removes a card', async () => {
    const { mcp, canvas } = stubExperiments()

    const moved = await rpc(mcp, 'tools/call', { name: 'canvas_change', arguments: { cardId: 'c2', x: 9 } })
    const removed = await rpc(mcp, 'tools/call', { name: 'canvas_remove', arguments: { cardId: 'c2' } })

    expect(answer(moved.message.result)).toEqual({ id: 'c2', x: 9 })
    expect(canvas.change).toHaveBeenCalledWith({ cardId: 'c2', x: 9 })
    expect(answer(removed.message.result)).toEqual({ removed: 'c2' })
    expect(canvas.remove).toHaveBeenCalledWith('c2')
  })

  it('answers a tool error, with what the canvas said, when it refuses', async () => {
    const { mcp, canvas } = stubExperiments()
    canvas.place.mockRejectedValueOnce(new Error('No test t9 in experiment e1.'))

    const { message } = await rpc(mcp, 'tools/call', {
      name: 'canvas_place',
      arguments: { experimentId: 'e1', content: { kind: 'progress', data: { testId: 't9' } } }
    })

    expect(message.result.isError).toBe(true)
    expect(message.result.content[0]?.text).toBe('No test t9 in experiment e1.')
  })

  it('describes each kind of card and says that a test card draws from the stored test', async () => {
    const { mcp } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/list')

    const place = message.result.tools.find((tool) => tool.name === 'canvas_place')?.description ?? ''
    for (const kind of [
      'requirements',
      'replay_plan',
      'progress',
      'result',
      'text_before_now',
      'choose_one',
      'built',
      'conclusion'
    ])
      expect(place).toContain(kind)
    expect(place).toContain('100,000 characters')
    expect(place).toContain('no scripts')
    const read = message.result.tools.find((tool) => tool.name === 'canvas')?.description ?? ''
    expect(read).toContain('comment')
    expect(place).toContain('never from anything given here')
    expect(place).toContain('only the user presses')
  })

  it.each([
    ['a card of an unknown kind', 'canvas_place', { experimentId: 'e1', content: { kind: 'pie', data: {} } }],
    [
      'a progress card with no test',
      'canvas_place',
      { experimentId: 'e1', content: { kind: 'progress', data: {} } }
    ],
    [
      'a choice with one option',
      'canvas_place',
      { experimentId: 'e1', content: { kind: 'choose_one', data: { question: 'Which?', options: ['A'] } } }
    ],
    [
      'a choice with the same option twice',
      'canvas_place',
      {
        experimentId: 'e1',
        content: { kind: 'choose_one', data: { question: 'Which?', options: ['A', 'A'] } }
      }
    ],
    ['a card too narrow to read', 'canvas_place', { experimentId: 'e1', w: 10, content: REQUIREMENTS }],
    ['a change with no card', 'canvas_change', { x: 1 }],
    ['a removal with no card', 'canvas_remove', {}]
  ])('answers an MCP error, and changes nothing, for %s', async (_name, name, args) => {
    const { mcp, canvas } = stubExperiments()

    const { message } = await rpc(mcp, 'tools/call', { name, arguments: args })

    expect(message.error ?? message.result.isError).toBeTruthy()
    expect(canvas.place).not.toHaveBeenCalled()
    expect(canvas.change).not.toHaveBeenCalled()
    expect(canvas.remove).not.toHaveBeenCalled()
  })

  it('offers no tool to pick an option or to write a comment: the user does both in the hub', async () => {
    const { mcp, canvas } = stubExperiments()

    const list = await rpc(mcp, 'tools/list')
    const call = await rpc(mcp, 'tools/call', {
      name: 'canvas_choose',
      arguments: { cardId: 'c1', choice: 'x' }
    })

    expect(list.message.result.tools.map((tool) => tool.name)).not.toContain('canvas_choose')
    expect(list.message.result.tools.map((tool) => tool.name)).not.toContain('canvas_comment')
    expect(JSON.stringify(call.message)).toMatch(/not found|unknown|error/i)
    expect(canvas.choose).not.toHaveBeenCalled()
  })
})
