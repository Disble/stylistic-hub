import { describe, expect, it } from 'vitest'
import { APPLY_FAILURE, CHUNK, DOC, FLASH, useApiV1 } from './__tests__/harness'

describe('API v1', { timeout: 30_000 }, () => {
  const setup = useApiV1()

  it('says the hub can analyze, with the chosen model', async () => {
    const { send } = await setup()

    const response = await send('GET', '/status')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ version: '0.0.1', analysis: { ready: true, model: FLASH } })
  })

  it('lists the modules it serves with their versions', async () => {
    const { send } = await setup()

    const response = await send('GET', '/modules')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ modules: [{ id: 'stylistic-addon', version: '1.2.3.0' }] })
  })

  it('says why the hub cannot analyze without a model', async () => {
    const { send } = await setup({ model: null })

    expect(await (await send('GET', '/status')).json()).toEqual({
      version: '0.0.1',
      analysis: { ready: false, reason: 'Choose an AI provider and a model in the Stylistic Hub first.' }
    })
  })

  it('analyzes a document: 202, then the suggestions under hub ids and the profile updated once', async () => {
    const { send, settleProfile: settle } = await setup()

    const started = await send('POST', `/documents/${DOC}/analyses`, {
      genre: 'narrativa-literaria',
      chunks: [CHUNK]
    })
    expect(started.status).toBe(202)
    const { id, status } = (await started.json()) as { id: string; status: string }
    expect(status).toBe('running')

    const analysis = await settle(`/analyses/${id}`)

    expect(analysis).toMatchObject({ id, documentId: DOC, status: 'completed', profile: 'updated' })
    const [chunk] = analysis['chunks'] as {
      id: string
      status: string
      dropped: number
      suggestions: { id: string }[]
    }[]
    expect(chunk).toMatchObject({ id: '0', status: 'completed', dropped: 0 })
    expect(chunk?.suggestions).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f]{16}$/),
        type: 'track-change',
        context: 'ni persona mayores que',
        anchor: 'persona mayores',
        suggestedText: 'personas mayores',
        justification: 'Concordancia de número.',
        category: 'gramatica',
        severity: 'high'
      }
    ])
    const document = await (await send('GET', `/documents/${DOC}`)).json()
    expect(document).toEqual({
      id: DOC,
      genre: 'narrativa-literaria',
      title: null,
      profile: { markdown: '# Perfil actualizado', updatedAt: expect.stringMatching(/^\d{4}-/) }
    })
  })

  it('reports a provider failure on its chunk, with the provider message', async () => {
    const { send, settleProfile: settle } = await setup({ fail: 'Huérfana' })

    const { id } = (await (
      await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    ).json()) as {
      id: string
    }
    const analysis = await settle(`/analyses/${id}`)

    expect(analysis).toMatchObject({ status: 'failed', profile: 'unchanged' })
    expect((analysis['chunks'] as { error: string }[])[0]?.error).toBe(
      'The model request failed: 400 {"type":"MissingSessionID"}'
    )
  })

  it('settles the analysis before its profile, and reports the live progress of a running one', async () => {
    const { send, settle, settleProfile, release } = await setup({
      hold: true,
      correctionProgress: [{ type: 'thinking-start' }, { type: 'writing' }, { type: 'checking' }]
    })
    const started = await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    const { id, progress: first } = (await started.json()) as { id: string; progress: unknown }
    expect(first).toBeNull()

    let running: Record<string, unknown> = {}
    for (let i = 0; i < 100 && !running['progress']; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      running = (await (await send('GET', `/analyses/${id}`)).json()) as Record<string, unknown>
    }
    expect(running).toMatchObject({ status: 'running', profile: 'pending' })
    expect(running['progress']).toEqual({ pass: 'correction', section: 'checking' })

    release()
    const settled = await settle(`/analyses/${id}`)
    expect(settled).toMatchObject({ status: 'completed', progress: null })
    expect(await settleProfile(`/analyses/${id}`)).toMatchObject({ profile: 'updated', progress: null })
  })

  it('refuses to analyze without a model, with a no_model problem', async () => {
    const { send } = await setup({ model: null })

    const response = await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })

    expect(response.status).toBe(409)
    expect(response.headers.get('content-type')).toBe('application/problem+json')
    expect(await response.json()).toEqual({
      type: 'urn:stylistic:problem:no_model',
      title: 'No AI model is chosen',
      status: 409,
      detail: 'Choose an AI provider and a model in the Stylistic Hub first.',
      code: 'no_model'
    })
  })

  it.each([
    [
      'a document id that is not a UUID',
      '/documents/not-a-uuid/analyses',
      { genre: 'general', chunks: [CHUNK] }
    ],
    ['an unknown genre', `/documents/${DOC}/analyses`, { genre: 'poesia', chunks: [CHUNK] }],
    ['no chunks', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [] }],
    ['repeated chunk ids', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK, CHUNK] }],
    ['an unknown field', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK], colour: 'x' }],
    [
      'an unknown chunk field',
      `/documents/${DOC}/analyses`,
      { genre: 'general', chunks: [{ ...CHUNK, index: 0 }] }
    ],
    [
      'the old Mastra body',
      `/documents/${DOC}/analyses`,
      { inputData: { text: 'Texto.', documentUuid: DOC } }
    ]
  ])('answers %s with a validation_failed problem', async (_case, path, body) => {
    const { send } = await setup()

    const response = await send('POST', path, body)

    expect(response.status).toBe(400)
    expect(response.headers.get('content-type')).toBe('application/problem+json')
    expect(await response.json()).toMatchObject({
      code: 'validation_failed',
      status: 400,
      detail: expect.any(String)
    })
  })

  it('cancels an analysis', async () => {
    const { send } = await setup()
    const { id } = (await (
      await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    ).json()) as {
      id: string
    }

    const response = await send('POST', `/analyses/${id}/cancel`)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id,
      status: expect.stringMatching(/^(canceled|completed)$/)
    })
  })

  it('keeps a canceled analysis profile pending, and the poll ends at once instead of waiting for it', async () => {
    const { send, settleProfile, release } = await setup({ hold: true })
    const { id } = (await (
      await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    ).json()) as { id: string }
    await send('POST', `/analyses/${id}/cancel`)
    release()

    const started = Date.now()
    expect(await settleProfile(`/analyses/${id}`)).toMatchObject({ status: 'canceled', profile: 'pending' })
    expect(Date.now() - started).toBeLessThan(5000)
  })

  it('answers an unknown analysis, document or feedback with a not_found problem', async () => {
    const { send } = await setup()
    const unknown = '00000000-0000-4000-8000-000000000000'

    for (const path of [`/analyses/${unknown}`, `/documents/${unknown}`, `/feedback/${unknown}`]) {
      const response = await send('GET', path)
      expect(response.status).toBe(404)
      expect(await response.json()).toMatchObject({ code: 'not_found' })
    }
    expect((await send('POST', `/analyses/${unknown}/cancel`)).status).toBe(404)
  })

  it('learns from feedback on a suggestion, by its id', async () => {
    const { send, settle } = await setup()
    const { id } = (await (
      await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    ).json()) as {
      id: string
    }
    const analysis = await settle(`/analyses/${id}`)
    const suggestionId = (analysis['chunks'] as { suggestions: { id: string }[] }[])[0]?.suggestions[0]?.id

    const submitted = await send('POST', '/feedback', {
      suggestionId,
      action: 'reject',
      comment: 'Uso voseo a propósito.'
    })
    expect(submitted.status).toBe(202)
    const { id: feedbackId, status } = (await submitted.json()) as { id: string; status: string }
    expect(status).toBe('pending')

    expect(await settle(`/feedback/${feedbackId}`)).toMatchObject({
      suggestionId,
      action: 'reject',
      status: 'completed',
      outcome: 'updated',
      summary: 'El autor usa voseo.'
    })
    expect(
      ((await (await send('GET', `/documents/${DOC}`)).json()) as { profile: { markdown: string } }).profile
        .markdown
    ).toBe('# Perfil con voseo')
  })

  it('refuses feedback on a suggestion the hub never made, or with a malformed id', async () => {
    const { send } = await setup()

    const unknown = await send('POST', '/feedback', { suggestionId: '0123456789abcdef', action: 'accept' })
    const malformed = await send('POST', '/feedback', { suggestionId: 'chunk0-1', action: 'accept' })

    expect(unknown.status).toBe(404)
    expect(await unknown.json()).toMatchObject({ code: 'not_found' })
    expect(malformed.status).toBe(400)
  })

  it('reports a suggestion the add-in could not apply, joined with what the hub stored: 202, no body', async () => {
    const { send, settle, reported } = await setup()
    const { id: analysisId } = (await (
      await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    ).json()) as { id: string }
    const analysis = await settle(`/analyses/${analysisId}`)
    const suggestion = (analysis['chunks'] as { suggestions: Record<string, unknown>[] }[])[0]?.suggestions[0]
    const failure = { ...APPLY_FAILURE, suggestionId: suggestion?.['id'] }

    const response = await send('POST', '/diagnostics/apply-failures', failure)

    expect(response.status).toBe(202)
    expect(await response.text()).toBe('')
    expect(reported).toEqual([
      {
        time: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
        ...failure,
        known: true,
        stored: { ...suggestion, analysisId, chunkId: CHUNK.id, documentId: DOC }
      }
    ])
  })

  it('still reports an apply failure for a suggestion id the hub never stored, flagged unknown', async () => {
    const { send, reported } = await setup()
    const failure = {
      ...APPLY_FAILURE,
      reason: 'covered-by-existing-cc',
      stage: 'unknown',
      message: 'No se pudo aislar el texto insertado'
    }

    const response = await send('POST', '/diagnostics/apply-failures', failure)

    expect(response.status).toBe(202)
    expect(reported).toEqual([{ time: expect.any(String), ...failure, known: false }])
  })

  it('joins each suggestion applied before it with what the hub stored, flagging the unknown ones', async () => {
    const { send, settle, reported } = await setup()
    const { id: analysisId } = (await (
      await send('POST', `/documents/${DOC}/analyses`, { genre: 'general', chunks: [CHUNK] })
    ).json()) as { id: string }
    const analysis = await settle(`/analyses/${analysisId}`)
    const earlier = (analysis['chunks'] as { suggestions: Record<string, unknown>[] }[])[0]?.suggestions[0]
    const failure = {
      ...APPLY_FAILURE,
      observedText: undefined,
      stage: 'context',
      rebasedContext: 'Huérfana, sin techo, ni personas mayores que cuidaran de ella.',
      observedTextUnavailable: 'anchor-not-found',
      appliedBefore: [earlier?.['id'], 'ffffffffffffffff']
    }

    const response = await send('POST', '/diagnostics/apply-failures', failure)

    expect(response.status).toBe(202)
    expect(reported).toEqual([
      {
        time: expect.any(String),
        ...failure,
        observedText: undefined,
        known: false,
        appliedBefore: [
          {
            suggestionId: earlier?.['id'],
            known: true,
            stored: { ...earlier, analysisId, chunkId: CHUNK.id, documentId: DOC }
          },
          { suggestionId: 'ffffffffffffffff', known: false }
        ]
      }
    ])
  })

  it.each([
    ['an unknown field', { ...APPLY_FAILURE, extra: 1 }],
    ['an unknown host field', { ...APPLY_FAILURE, host: { ...APPLY_FAILURE.host, arch: 'x64' } }],
    ['a malformed suggestion id', { ...APPLY_FAILURE, suggestionId: 'chunk0-1' }],
    ['a document id that is not a UUID', { ...APPLY_FAILURE, documentId: 'doc' }],
    ['an unknown stage', { ...APPLY_FAILURE, stage: 'body' }],
    ['an empty message', { ...APPLY_FAILURE, message: '' }],
    ['a message over 500 characters', { ...APPLY_FAILURE, message: 'x'.repeat(501) }],
    ['observed text over 4000 characters', { ...APPLY_FAILURE, observedText: 'x'.repeat(4001) }],
    ['no add-in version', { ...APPLY_FAILURE, addinVersion: '' }],
    ['no reason', { ...APPLY_FAILURE, reason: undefined }],
    ['an unknown reason', { ...APPLY_FAILURE, reason: 'timeout' }],
    ['a rebased context over 4000 characters', { ...APPLY_FAILURE, rebasedContext: 'x'.repeat(4001) }],
    [
      'an unknown unavailable reason',
      { ...APPLY_FAILURE, stage: 'context', observedText: undefined, observedTextUnavailable: 'gone' }
    ],
    [
      'observed text marked unavailable outside the context stage',
      { ...APPLY_FAILURE, observedText: undefined, observedTextUnavailable: 'read-failed' }
    ],
    [
      'observed text both sent and marked unavailable',
      { ...APPLY_FAILURE, stage: 'context', observedTextUnavailable: 'read-failed' }
    ],
    ['a malformed id applied before', { ...APPLY_FAILURE, appliedBefore: ['chunk0-1'] }],
    ['over 200 ids applied before', { ...APPLY_FAILURE, appliedBefore: Array(201).fill('0123456789abcdef') }]
  ])('refuses an apply failure with %s, reporting nothing', async (_, body) => {
    const { send, reported } = await setup()

    const response = await send('POST', '/diagnostics/apply-failures', body)

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ code: 'validation_failed' })
    expect(reported).toEqual([])
  })

  it('reads, saves and clears the correction instructions', async () => {
    const { send } = await setup()

    expect(await (await send('GET', '/preferences')).json()).toEqual({
      correctionInstructions: null,
      correctionInstructionsMaxLength: 4000
    })
    expect(
      await (await send('PUT', '/preferences', { correctionInstructions: '  Respeta el voseo  ' })).json()
    ).toEqual({
      correctionInstructions: 'Respeta el voseo',
      correctionInstructionsMaxLength: 4000
    })
    expect(await (await send('PUT', '/preferences', { correctionInstructions: null })).json()).toMatchObject({
      correctionInstructions: null
    })
    expect((await send('PUT', '/preferences', { correctionInstructions: 'x'.repeat(4001) })).status).toBe(400)
    expect((await send('PUT', '/preferences', { correctionInstructions: 'x', extra: true })).status).toBe(400)
  })

  it('keeps the correction instructions routes as they were while fast mode changes', async () => {
    const { send } = await setup()

    await send('PUT', '/preferences/fast-mode', { enabled: true })
    const saved = await send('PUT', '/preferences', { correctionInstructions: 'Respeta el voseo' })

    expect(await saved.json()).toEqual({
      correctionInstructions: 'Respeta el voseo',
      correctionInstructionsMaxLength: 4000
    })
    expect(await (await send('GET', '/preferences')).json()).toEqual({
      correctionInstructions: 'Respeta el voseo',
      correctionInstructionsMaxLength: 4000
    })
    expect(await (await send('GET', '/preferences/fast-mode')).json()).toMatchObject({ enabled: true })
  })

  describe('fast mode', () => {
    it('is off by default, with whether the chosen model has a faster tier and its name', async () => {
      const { send } = await setup({ fast: { supported: true, model: 'openai-codex/gpt-6.1-sol' } })

      const response = await send('GET', '/preferences/fast-mode')

      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({
        enabled: false,
        supported: true,
        model: 'openai-codex/gpt-6.1-sol'
      })
    })

    it('says no model when none is chosen', async () => {
      const { send } = await setup({ fast: { supported: false, model: null } })

      expect(await (await send('GET', '/preferences/fast-mode')).json()).toEqual({
        enabled: false,
        supported: false,
        model: null
      })
    })

    it('saves the switch and answers as the read does', async () => {
      const { send } = await setup({ fast: { supported: true, model: 'anthropic/claude-opus-5-5' } })

      const on = await send('PUT', '/preferences/fast-mode', { enabled: true })

      expect(on.status).toBe(200)
      expect(await on.json()).toEqual({
        enabled: true,
        supported: true,
        model: 'anthropic/claude-opus-5-5'
      })
      expect(await (await send('GET', '/preferences/fast-mode')).json()).toMatchObject({ enabled: true })
      expect(await (await send('PUT', '/preferences/fast-mode', { enabled: false })).json()).toMatchObject({
        enabled: false
      })
      expect(await (await send('GET', '/preferences/fast-mode')).json()).toMatchObject({ enabled: false })
    })

    it.each([
      ['an empty body', {}],
      ['a switch that is not a boolean', { enabled: 'yes' }],
      ['a null switch', { enabled: null }],
      ['an unknown field', { enabled: true, extra: true }]
    ])('refuses %s with a validation problem and keeps the switch', async (_, body) => {
      const { send } = await setup()

      const response = await send('PUT', '/preferences/fast-mode', body)

      expect(response.status).toBe(400)
      expect(await response.json()).toMatchObject({ code: 'validation_failed' })
      expect(await (await send('GET', '/preferences/fast-mode')).json()).toMatchObject({ enabled: false })
    })
  })

  it('refuses a body over the limit with a payload_too_large problem', async () => {
    const { send } = await setup()

    const response = await send('POST', `/documents/${DOC}/analyses`, {
      genre: 'general',
      chunks: [{ id: '0', text: 'x'.repeat(11 * 1024 * 1024) }]
    })

    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({ code: 'payload_too_large' })
  })

  it('publishes its contract as OpenAPI 3.1, with every route behind the bearer token', async () => {
    const { send } = await setup()

    const doc = (await (await send('GET', '/openapi.json')).json()) as {
      openapi: string
      servers: { url: string }[]
      paths: Record<string, Record<string, { security?: unknown }>>
      components: { securitySchemes: Record<string, unknown>; schemas: Record<string, unknown> }
    }

    expect(doc.openapi).toBe('3.1.0')
    expect(doc.servers).toEqual([{ url: '/api/v1' }])
    expect(Object.keys(doc.paths).sort()).toEqual([
      '/analyses',
      '/analyses/{analysisId}',
      '/analyses/{analysisId}/cancel',
      '/developer/switches',
      '/diagnostics/apply-failures',
      '/documents',
      '/documents/{documentId}',
      '/documents/{documentId}/analyses',
      '/documents/{documentId}/profile',
      '/documents/{documentId}/profile/proposal',
      '/documents/{documentId}/profile/proposal/stream',
      '/documents/{documentId}/title',
      '/experiments',
      '/experiments/cards/{cardId}/choice',
      '/experiments/cards/{cardId}/comment',
      '/experiments/tests/{testId}/record',
      '/experiments/tests/{testId}/start',
      '/experiments/{experimentId}',
      '/experiments/{experimentId}/canvas',
      '/experiments/{experimentId}/close',
      '/feedback',
      '/feedback/{feedbackId}',
      '/inquiries',
      '/inquiries/availability',
      '/inquiries/progress/{progressId}',
      '/modules',
      '/observability/agent',
      '/observability/analyses',
      '/observability/analyses/{analysisId}',
      '/observability/author',
      '/observability/breakdown',
      '/observability/requests',
      '/observability/series',
      '/observability/suggestions',
      '/observability/totals',
      '/pipeline',
      '/pipeline/models',
      '/pipeline/steps/{step}/options/{option}',
      '/preferences',
      '/preferences/fast-mode',
      '/profile/proposal/capabilities',
      '/status'
    ])
    for (const operations of Object.values(doc.paths)) {
      for (const operation of Object.values(operations)) expect(operation.security).toEqual([{ Bearer: [] }])
    }
    expect(doc.components.securitySchemes['Bearer']).toMatchObject({ type: 'http', scheme: 'bearer' })
    expect(Object.keys(doc.components.schemas)).toEqual(
      expect.arrayContaining([
        'Analysis',
        'Chunk',
        'Suggestion',
        'Feedback',
        'FeedbackRequest',
        'Problem',
        'ProviderProblem',
        'Status',
        'Document'
      ])
    )
    expect(doc.components.schemas).toMatchObject({
      FeedbackRequest: { properties: { consulted: { type: 'boolean', enum: [true] } } },
      Feedback: { properties: { consulted: { type: 'boolean', enum: [true] } } }
    })
  })
})
