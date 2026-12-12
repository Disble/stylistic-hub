import { describe, expect, it } from 'vitest'
import { DOCUMENT_PROFILE_AGENT_INSTRUCTIONS } from '../../../analysis/prompts/document-profile-agent.prompt'
import { DOC, useApiV1 } from './__tests__/harness'

/** The route under test. */
const PROPOSAL = `/documents/${DOC}/profile/proposal`

describe('API v1 profile proposal', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  it('answers the revised profile and its summary, asked with the editor text and the request', async () => {
    const { send, documents, calls } = await setup()
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', PROPOSAL, {
      markdown: '# Lo que el editor tiene abierto',
      request: 'Añade que uso voseo'
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      markdown: '# Perfil actualizado',
      summary: 'Añadido un patrón.'
    })
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ system: DOCUMENT_PROFILE_AGENT_INSTRUCTIONS, temperature: 0 })
    expect(calls[0]?.prompt).toContain('# Lo que el editor tiene abierto')
    expect(calls[0]?.prompt).toContain('Añade que uso voseo')
    expect(calls[0]?.prompt).not.toContain('## CRITERIOS DE INTERVENCIÓN')
  })

  it('stores nothing: the document table is exactly as it was and no other model call is made', async () => {
    const { send, documents, calls, documentRows } = await setup()
    documents.resolve({ documentKey: DOC })
    documents.setCustomTitle(DOC, 'Mi novela')
    const before = documentRows()

    await send('POST', PROPOSAL, { markdown: '# Otro', request: 'Explícame la primera regla' })

    expect(documentRows()).toEqual(before)
    expect(calls).toHaveLength(1)
  })

  it('answers an unknown document with a not_found problem and asks the model nothing', async () => {
    const { send, calls } = await setup()

    const response = await send('POST', PROPOSAL, { markdown: '# x', request: 'Haz algo' })

    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ code: 'not_found' })
    expect(calls).toHaveLength(0)
  })

  it('answers the no_model problem when no model is chosen, and asks the model nothing', async () => {
    const { send, documents, calls } = await setup({ model: null })
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', PROPOSAL, { markdown: '# x', request: 'Haz algo' })

    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      code: 'no_model',
      detail: expect.stringContaining('Choose an AI provider')
    })
    expect(calls).toHaveLength(0)
  })

  it.each([
    ['no request', { markdown: '# x' }],
    ['an empty request', { markdown: '# x', request: '' }],
    ['a request over 4000 characters', { markdown: '# x', request: 'a'.repeat(4001) }],
    ['no markdown', { request: 'Haz algo' }],
    ['markdown over 200000 characters', { markdown: 'a'.repeat(200_001), request: 'Haz algo' }],
    ['an unknown field', { markdown: '# x', request: 'Haz algo', colour: 'red' }]
  ])('refuses %s, asking the model nothing', async (_name, body) => {
    const { send, documents, calls } = await setup()
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', PROPOSAL, body)

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    expect(calls).toHaveLength(0)
  })

  it('accepts the longest request and the largest profile', async () => {
    const { send, documents } = await setup()
    documents.resolve({ documentKey: DOC })

    const response = await send('POST', PROPOSAL, {
      markdown: 'a'.repeat(200_000),
      request: 'a'.repeat(4000)
    })

    expect(response.status).toBe(200)
  })
})
