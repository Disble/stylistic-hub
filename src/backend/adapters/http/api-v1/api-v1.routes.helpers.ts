import type { OpenAPIHono } from '@hono/zod-openapi'
import { Problem } from '../../../analysis/errors'
import type { StoredDocument } from '../../../ports/document-repository'
import { answerDocument, answerPreferences, joinSuggestion } from './api-v1.helpers'
import { routes } from './api-v1.routes.schema'
import type { ApiV1Options } from './api-v1.types'

/** The hub's own state: its version, whether it can analyze, and the modules it serves. */
export function registerStatusRoutes(
  api: OpenAPIHono,
  { serverVersion, analyses, modules }: Pick<ApiV1Options, 'serverVersion' | 'analyses' | 'modules'>
): void {
  api.openapi(routes.status, async (c) =>
    c.json({ version: serverVersion, analysis: await analyses.readiness() }, 200)
  )
  api.openapi(routes.modules, (c) =>
    c.json({ modules: modules.map(({ id, version }) => ({ id, version })) }, 200)
  )
}

/** Documents and their profiles: listing, reading, saving, proposing a revision and renaming. */
export function registerDocumentRoutes(
  api: OpenAPIHono,
  { documents, profile, proposals }: Pick<ApiV1Options, 'documents' | 'profile' | 'proposals'>
): void {
  /** The document, or a `not_found` problem. */
  const found = (documentId: string): StoredDocument => {
    const document = documents.get(documentId)
    if (!document) throw new Problem('not_found', `No document ${documentId}: it has not been analyzed yet.`)
    return document
  }

  api.openapi(routes.documents, (c) => c.json({ documents: documents.list().map(answerDocument) }, 200))

  api.openapi(routes.document, (c) => c.json(answerDocument(found(c.req.valid('param').documentId)), 200))

  api.openapi(routes.saveProfile, async (c) => {
    const { documentId } = c.req.valid('param')
    const { markdown, expectedUpdatedAt } = c.req.valid('json')
    const outcome = await profile.save(documentId, markdown, expectedUpdatedAt)
    if (outcome === 'conflict') {
      throw new Problem('conflict', 'The profile changed since it was loaded: an analysis updated it.')
    }
    return c.json(answerDocument(found(documentId)), 200)
  })

  api.openapi(routes.proposeProfile, async (c) =>
    c.json(await proposals.propose(c.req.valid('param').documentId, c.req.valid('json')), 200)
  )

  api.openapi(routes.renameDocument, (c) => {
    const { documentId } = c.req.valid('param')
    documents.setCustomTitle(documentId, c.req.valid('json').title)
    return c.json(answerDocument(found(documentId)), 200)
  })
}

/** Analyses and the feedback on their suggestions. */
export function registerAnalysisRoutes(
  api: OpenAPIHono,
  {
    analyses,
    feedback,
    suggestions,
    documents
  }: Pick<ApiV1Options, 'analyses' | 'feedback' | 'suggestions' | 'documents'>
): void {
  api.openapi(routes.startAnalysis, async (c) => {
    const analysis = await analyses.start(c.req.valid('param').documentId, c.req.valid('json'))
    return c.json(analysis, 202)
  })

  api.openapi(routes.runningAnalyses, async (c) => {
    // Read through the service, which settles a run that stopped without finishing, and drop those.
    const read = await Promise.all(suggestions.runningIds().map((id) => analyses.get(id)))
    const running = read.filter((analysis) => analysis.status === 'running')
    return c.json(
      {
        analyses: running.map((analysis) => ({
          ...analysis,
          documentTitle: documents.get(analysis.documentId)?.title ?? null
        }))
      },
      200
    )
  })

  api.openapi(routes.analysis, async (c) => c.json(await analyses.get(c.req.valid('param').analysisId), 200))

  api.openapi(routes.cancelAnalysis, async (c) =>
    c.json(await analyses.cancel(c.req.valid('param').analysisId), 200)
  )

  api.openapi(routes.submitFeedback, async (c) => c.json(await feedback.submit(c.req.valid('json')), 202))

  api.openapi(routes.feedback, (c) => c.json(feedback.get(c.req.valid('param').feedbackId), 200))
}

/** The standing correction instructions, and the apply failures the task pane reports. */
export function registerPreferenceRoutes(
  api: OpenAPIHono,
  {
    preferences,
    fastSupport,
    suggestions,
    reportApplyFailure
  }: Pick<ApiV1Options, 'preferences' | 'fastSupport' | 'suggestions' | 'reportApplyFailure'>
): void {
  api.openapi(routes.preferences, (c) =>
    c.json(answerPreferences(preferences.getCorrectionInstructions()), 200)
  )

  api.openapi(routes.savePreferences, (c) =>
    c.json(
      answerPreferences(preferences.setCorrectionInstructions(c.req.valid('json').correctionInstructions)),
      200
    )
  )

  api.openapi(routes.fastMode, async (c) =>
    c.json({ enabled: preferences.getFastMode(), ...(await fastSupport()) }, 200)
  )

  api.openapi(routes.saveFastMode, async (c) =>
    c.json({ enabled: preferences.setFastMode(c.req.valid('json').enabled), ...(await fastSupport()) }, 200)
  )

  api.openapi(routes.developerSwitches, (c) => c.json(preferences.getDeveloperSwitches(), 200))

  api.openapi(routes.saveDeveloperSwitches, (c) =>
    c.json(preferences.setDeveloperSwitches(c.req.valid('json')), 200)
  )

  api.openapi(routes.reportApplyFailure, (c) => {
    const { appliedBefore, ...failure } = c.req.valid('json')
    reportApplyFailure({
      time: new Date().toISOString(),
      ...failure,
      ...joinSuggestion(suggestions, failure.suggestionId),
      ...(appliedBefore && {
        appliedBefore: appliedBefore.map((suggestionId) => ({
          suggestionId,
          ...joinSuggestion(suggestions, suggestionId)
        }))
      })
    })
    return c.body(null, 202)
  })
}
