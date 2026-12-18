// Copied from stylistics-backend@8165af5 (load-author-profile and correct-text schemas). Hub
// changes: no user or database ids, since the document key identifies the document, and no public
// input schema, since API v1 validates its own request.
import { z } from 'zod'

/** Canonical correction categories shared by the stylistic agent and author profiles. */
const stylisticCorrectionCategorySchema = z.enum([
  'ortografia',
  'gramatica',
  'puntuacion',
  'tipografia',
  'lexico',
  'estilo'
])

/** Fields every suggestion carries. */
const stylisticSuggestionBaseSchema = z
  .object({
    context: z
      .string()
      .describe(
        'Fragmento suficientemente largo para localizar la corrección de forma inequívoca en el documento.'
      ),
    anchor: z
      .string()
      .describe(
        'Parte exacta del texto que se resalta y reemplaza. Puede ser un solo carácter, una palabra, o un párrafo completo.'
      ),
    justification: z.string(),
    category: stylisticCorrectionCategorySchema,
    severity: z.enum(['high', 'medium', 'low'])
  })
  .strict()

/** Portable transport schema shared across providers for one model-emitted suggestion. */
export const portableStylisticSuggestionSchema = stylisticSuggestionBaseSchema
  .extend({
    type: z.enum(['track-change', 'comment-only']),
    suggestedText: z
      .string()
      .optional()
      .describe(
        'Representación textual del reemplazo del anchor. Solo es obligatoria para track-change; comment-only debe omitirla.'
      ),
    covers: z
      .array(z.string())
      .optional()
      .describe(
        'Ids de los hallazgos estáticos que esta sugerencia ya resuelve. Omítelo si no hay hallazgos.'
      ),
    // Optional so a model that leaves it out does not fail the step; its suggestion then keeps its labels.
    kind: z
      .enum(['error', 'mejora', 'variante'])
      .optional()
      .describe('El caso que decidiste en <metodo>: error, mejora o variante.')
  })
  .strict()

/** Validates one replacement-oriented suggestion emitted by the correction agent. */
export const stylisticTrackChangeSuggestionSchema = stylisticSuggestionBaseSchema
  .extend({
    type: z.literal('track-change'),
    suggestedText: z.string().describe('Reemplazo exacto del anchor. Nunca igual al anchor.')
  })
  .strict()

/** Validates one editorial note that should not rewrite the source text. */
export const stylisticCommentOnlySuggestionSchema = stylisticSuggestionBaseSchema
  .extend({ type: z.literal('comment-only') })
  .strict()

/** Accepts either supported internal suggestion shape after deterministic normalization. */
export const stylisticSuggestionSchema = z.discriminatedUnion('type', [
  stylisticTrackChangeSuggestionSchema,
  stylisticCommentOnlySuggestionSchema
])

/**
 * What the model answers about the step-1 findings besides `covers`. Both fields are optional: an
 * output stored before findings existed has neither, and a part without findings needs neither.
 */
const findingDecisionsShape = {
  passThrough: z
    .array(z.string())
    .optional()
    .describe('Ids de hallazgos estáticos que aceptas tal cual; el hub construye la sugerencia.'),
  discarded: z
    .array(z.object({ id: z.string(), reason: z.string() }))
    .optional()
    .describe('Hallazgos estáticos que descartas, cada uno con el motivo.')
}

/** Describes the portable structured output requested from the model transport. */
export const portableStylisticWorkflowOutputSchema = z.object({
  ...findingDecisionsShape,
  suggestions: z
    .array(portableStylisticSuggestionSchema)
    .describe('Corrections to apply. Each item must describe one localized change only.'),
  cleanPatterns: z
    .array(z.string())
    .describe('Profile patterns found in the text with positive evidence of correct usage.'),
  conventions: z
    .array(z.string())
    .describe(
      'Choices the text keeps consistently where the norm allows more than one, e.g. its quotation marks. One line each.'
    )
})

/** Describes the normalized workflow output returned to correction callers. */
export const stylisticWorkflowOutputSchema = z.object({
  ...findingDecisionsShape,
  // The case each suggestion declared, by position; kept beside them because a stored suggestion has none.
  cases: z.array(z.enum(['error', 'mejora', 'variante']).nullable()).optional(),
  suggestions: z
    .array(stylisticSuggestionSchema)
    .describe('Corrections to apply. Each item must describe one localized change only.'),
  cleanPatterns: z
    .array(z.string())
    .describe('Profile patterns found in the text with positive evidence of correct usage.'),
  conventions: z
    .array(z.string())
    .describe(
      'Choices the text keeps consistently where the norm allows more than one, e.g. its quotation marks. One line each.'
    )
})

/** Structured result expected from the document-profile agent. */
export const updateDocumentStyleProfileResultSchema = z.object({
  profileMarkdown: z.string().min(1),
  changeSummary: z.string().min(1)
})
