import { z } from '@hono/zod-openapi'
import { nullableOf, pageOf, readRoute, resourceRoute } from './api-v1.helpers'

/** An instant, as the API takes it everywhere: ISO 8601 with its offset. */
const InstantSchema = z.iso.datetime({ offset: true })

/** The cases a suggestion declares. */
const CaseSchema = z.enum(['error', 'mejora', 'variante'])

/** What the author did with a suggestion. */
const DecisionSchema = z.enum(['accept', 'reject'])

/** A suggestion's category or severity as a filter: bounded text, since it is not a closed set here. */
const KindSchema = z.string().min(1).max(64).optional()

/** The period and the filters every read of the record takes; each one left out is no bound. */
const FilterQuerySchema = z.object({
  from: InstantSchema.optional().openapi({ description: 'Start of the period, included.' }),
  to: InstantSchema.optional().openapi({ description: 'End of the period, not included.' }),
  step: z.string().min(1).optional(),
  model: z.string().min(1).optional(),
  documentKey: z.string().min(1).optional(),
  promptVersion: z.string().min(1).optional(),
  case: CaseSchema.optional(),
  // Not a closed set here: the model's categories are in the analysis schemas, and a suggestion kept from
  // before the record may carry another value.
  category: KindSchema.openapi({ description: "The suggestion's category, such as `gramatica`." }),
  severity: KindSchema.openapi({ description: "The suggestion's severity: `high`, `medium` or `low`." }),
  analysis: z.enum(['latest']).optional().openapi({
    description:
      'With `latest`, only what the newest analysis of each document produced (the one whose first step started last).'
  })
})

/** The page of a list. */
const PagingQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0)
})

/** The breakdown's one extra parameter: what to group by. */
const BreakdownQuerySchema = FilterQuerySchema.extend({
  by: z.enum(['step', 'model', 'document', 'promptVersion', 'case', 'category', 'severity'])
})

/** The analyses list's extra parameter. */
const AnalysesQuerySchema = FilterQuerySchema.extend(PagingQuerySchema.shape).extend({
  search: z
    .string()
    .min(1)
    .optional()
    .openapi({ description: 'Text in what any step of the analysis received or answered.' })
})

/** The model requests list's extra parameters. */
const RequestsQuerySchema = FilterQuerySchema.extend(PagingQuerySchema.shape).extend({
  // Capped at what the record's 32-bit comparison takes, so a larger number is refused, not an error.
  minDurationMs: z.coerce.number().int().min(0).max(2_147_483_647).optional(),
  minRejected: z.coerce.number().int().min(0).max(2_147_483_647).optional(),
  search: z
    .string()
    .min(1)
    .optional()
    .openapi({ description: 'Text in what the model received or answered.' }),
  sort: z.enum(['started', 'duration']).optional().openapi({ description: 'Both put the largest first.' })
})

/** The suggestions list's extra parameters. */
const SuggestionsQuerySchema = FilterQuerySchema.extend(PagingQuerySchema.shape).extend({
  decision: z.enum(['accept', 'reject', 'none']).optional(),
  search: z.string().min(1).optional().openapi({ description: 'Text in the suggestion as stored.' })
})

/** What the model requests of a period used, and the suggestions they produced. */
const TotalsSchema = z
  .object({
    requests: z.number().int(),
    inputTokens: z.number(),
    outputTokens: z.number(),
    cacheReadTokens: z.number(),
    cacheWriteTokens: z.number(),
    reasoningTokens: z.number(),
    cost: z.number(),
    suggestions: z.number().int(),
    accepted: z.number().int(),
    rejected: z.number().int(),
    analyses: z.number().int().openapi({ description: 'The analyses the filters leave.' })
  })
  .openapi('ObservabilityTotals')

/** The tokens, cost and suggestions that analyses, requests and breakdown rows all report. */
const spend = { tokens: z.number(), cost: z.number(), suggestions: z.number().int() }

/** The figures of one value of a breakdown, for one period. */
const FiguresSchema = z.object({
  requests: z.number().int(),
  accepted: z.number().int(),
  rejected: z.number().int(),
  ...spend
})

/** One value of the dimension a breakdown groups by. */
const BreakdownSchema = z
  .object({
    rows: z.array(
      FiguresSchema.extend({
        key: z.string().nullable(),
        title: z.string().nullable().openapi({
          description: 'The document’s title as the hub shows it, when grouped by document; else null.'
        }),
        lastSeen: z.string().nullable().openapi({
          description:
            'When the last request with this value started, over the whole record; null for a case.'
        }),
        step: z
          .string()
          .nullable()
          .openapi({ description: 'For a prompt version, the step most of its requests ran in; else null.' }),
        firstSeen: z.string().nullable().openapi({
          description:
            'When the first request with this value started, over the whole record; null for a case.'
        }),
        previous: FiguresSchema.nullable().openapi({
          description:
            'The same figures for the period of equal length just before `from`; null when `from` or `to` is left out.'
        })
      })
    )
  })
  .openapi('ObservabilityBreakdown')

/** Tokens and cost per day (in the computer's time zone) with a model request. */
const SeriesSchema = z
  .object({
    rows: z.array(
      z.object({
        day: z.string(),
        inputTokens: z.number(),
        cacheReadTokens: z.number(),
        outputTokens: z.number(),
        cost: z.number(),
        inputCost: z.number(),
        cacheReadCost: z.number(),
        outputCost: z.number()
      })
    )
  })
  .openapi('ObservabilitySeries')

/** What the author of a text wants to see of the suggestions: the counts by what was decided, and the headline. */
const DecisionCountsShape = {
  accepted: z.number().int(),
  rejected: z.number().int(),
  notReviewed: z.number().int().openapi({ description: 'Suggestions with no decision yet.' })
}

/** The two figures a period is summed up by. */
const HeadlineSchema = z.object({
  acceptedShare: z
    .number()
    .nullable()
    .openapi({ description: 'Accepted over accepted plus rejected; null when none was reviewed.' }),
  suggestionsPerThousandWords: z.number().nullable().openapi({
    description:
      'Suggestions of the listed analyses per 1,000 words of their text; null when they have no words.'
  })
})

/** The suggestions per week, analysis and category, and the headline of the period and of the one before. */
const AuthorSchema = z
  .object({
    weeks: z.array(
      z.object({
        week: z.string().openapi({ description: 'The Monday that starts the week, `YYYY-MM-DD`.' }),
        ...DecisionCountsShape
      })
    ),
    analyses: z.array(
      z.object({
        analysisId: z.string(),
        startedAt: z.string(),
        words: z
          .number()
          .int()
          .openapi({ description: 'Runs of non-space characters in the text of its parts.' }),
        suggestions: z.number().int()
      })
    ),
    categories: z.array(
      z.object({ category: z.string(), suggestions: z.number().int(), ...DecisionCountsShape })
    ),
    headline: HeadlineSchema,
    previous: HeadlineSchema.nullable().openapi({
      description:
        'The same figures for the period of equal length just before `from`; null when `from` or `to` is left out.'
    })
  })
  .openapi('ObservabilityAuthor')

/** The status of an analysis, as `GET /analyses/{analysisId}` gives it. */
const AnalysisStatusSchema = z.enum(['running', 'completed', 'partial', 'failed', 'canceled'])

/** A document's title as the hub shows it; null when the hub no longer has the document or it has none. */
const documentTitle = z.string().nullable()

/** One analysis of the record. */
const AnalysisItemSchema = z.object({
  analysisId: z.string(),
  startedAt: z
    .string()
    .nullable()
    .openapi({ description: 'Null for an analysis kept from before the record.' }),
  status: AnalysisStatusSchema.nullable(),
  documentKey: z.string().nullable(),
  documentTitle,
  parts: z.number().int(),
  requests: z.number().int(),
  durationMs: z.number().int(),
  accepted: z
    .number()
    .int()
    .openapi({ description: 'Its suggestions the author accepted (latest decision).' }),
  rejected: z
    .number()
    .int()
    .openapi({ description: 'Its suggestions the author rejected (latest decision).' }),
  ...spend
})

/** One request to the model. */
const RequestItemSchema = z.object({
  id: z.string(),
  analysisId: z.string().nullable(),
  startedAt: z.string(),
  documentKey: z.string().nullable(),
  documentTitle,
  step: z.string().nullable(),
  part: z.number().int().nullable(),
  model: z.string().nullable(),
  promptVersion: z.string().nullable(),
  preview: z
    .string()
    .nullable()
    .openapi({ description: 'The first 200 characters of what the model received.' }),
  durationMs: z.number().int(),
  rejected: z.number().int(),
  ...spend
})

/** Who wrote a suggestion: the model, or a static finding the model passed on; null for one kept from before the record. */
const OriginSchema = z.enum(['model', 'static']).nullable()

/** One suggestion of the record. */
const SuggestionItemSchema = z.object({
  id: z.string(),
  analysisId: z.string(),
  suggestedAt: z.string().nullable(),
  case: CaseSchema.nullable(),
  origin: OriginSchema,
  category: z.string(),
  severity: z.string(),
  step: z.string().nullable().openapi({ description: 'The step of the request that wrote it.' }),
  part: z.number().int(),
  body: z.record(z.string(), z.unknown()).openapi({ description: 'The suggestion as the hub stores it.' }),
  decision: DecisionSchema.nullable().openapi({ description: 'The latest decision, if there is one.' }),
  documentKey: z.string().nullable(),
  documentTitle
})

/** One step of an analysis, with every column the record keeps. */
const SpanSchema = z.object({
  id: z.string(),
  kind: z.enum(['model', 'local']),
  startedAt: z.string(),
  endedAt: z.string(),
  fastTier: z.boolean().nullable(),
  ...nullableOf(z.string(), [
    'analysisId',
    'chunkId',
    'documentKey',
    'step',
    'firstTokenAt',
    'provider',
    'model',
    'promptVersion',
    'responseId',
    'stopReason',
    'error',
    'system',
    'input',
    'output'
  ]),
  ...nullableOf(z.number(), [
    'part',
    'inputTokens',
    'outputTokens',
    'cacheReadTokens',
    'cacheWriteTokens',
    'reasoningTokens',
    'cost',
    'inputCost',
    'outputCost',
    'cacheReadCost',
    'cacheWriteCost'
  ])
})

/** One analysis with its steps in time order and the suggestions it produced. */
export const AnalysisDetailSchema = z
  .object({
    analysisId: z.string(),
    status: AnalysisStatusSchema.nullable(),
    documentKey: z.string().nullable(),
    documentTitle,
    spans: z.array(SpanSchema),
    suggestions: z.array(
      z.object({
        id: z.string(),
        spanId: z
          .string()
          .nullable()
          .openapi({ description: 'The step that produced it, if the record has it.' }),
        chunkId: z.string(),
        part: z.number().int(),
        position: z.number().int(),
        category: z.string(),
        severity: z.string(),
        case: CaseSchema.nullable(),
        origin: OriginSchema,
        body: z.record(z.string(), z.unknown()),
        decision: DecisionSchema.nullable()
      })
    )
  })
  .openapi('ObservabilityAnalysis')

/** The routes that read what the backend recorded of its work (docs/api.md, "Observability"). */
export const observabilityRoutes = {
  totals: readRoute({
    path: '/observability/totals',
    summary: 'What the model requests of a period used, and the suggestions they produced',
    query: FilterQuerySchema,
    schema: TotalsSchema,
    description: 'The totals'
  }),
  breakdown: readRoute({
    path: '/observability/breakdown',
    summary: 'The same totals per value of one dimension, with the period before',
    query: BreakdownQuerySchema,
    schema: BreakdownSchema,
    description: 'One row per value'
  }),
  series: readRoute({
    path: '/observability/series',
    summary: 'Tokens and cost per day, oldest first',
    query: FilterQuerySchema,
    schema: SeriesSchema,
    description: 'One row per day with a model request'
  }),
  author: readRoute({
    path: '/observability/author',
    summary: 'The suggestions per week, per analysis and per category, for the author charts',
    query: FilterQuerySchema,
    schema: AuthorSchema,
    description: 'The weeks, analyses and categories of the period, and its headline with the period before'
  }),
  analyses: readRoute({
    path: '/observability/analyses',
    summary: 'The analyses, newest first',
    query: AnalysesQuerySchema,
    schema: pageOf(AnalysisItemSchema, 'ObservabilityAnalyses'),
    description: 'A page of analyses'
  }),
  requests: readRoute({
    path: '/observability/requests',
    summary: 'The requests to the model, newest first unless sorted by duration',
    query: RequestsQuerySchema,
    schema: pageOf(RequestItemSchema, 'ObservabilityRequests', {
      cost: z.number().openapi({ description: 'The cost of all the matching requests.' }),
      tokens: z
        .number()
        .openapi({ description: 'Their tokens, input plus output plus cache read and write.' }),
      suggestions: z.number().int().openapi({ description: 'The suggestions they wrote.' }),
      rejected: z.number().int().openapi({ description: 'Those the author rejected.' })
    }),
    description: 'A page of requests'
  }),
  suggestions: readRoute({
    path: '/observability/suggestions',
    summary: 'The suggestions, newest first, with the author’s latest decision',
    query: SuggestionsQuerySchema,
    schema: pageOf(SuggestionItemSchema, 'ObservabilitySuggestions', {
      requests: z
        .number()
        .int()
        .openapi({ description: 'The model requests all the matching suggestions come from.' }),
      analyses: z
        .number()
        .int()
        .openapi({ description: 'The analyses all the matching suggestions come from.' })
    }),
    description: 'A page of suggestions'
  }),
  analysis: resourceRoute({
    method: 'get',
    path: '/observability/analyses/{analysisId}',
    param: 'analysisId',
    summary: 'One analysis with its steps in time order and the suggestions it produced',
    schema: AnalysisDetailSchema,
    description: 'The analysis',
    missing: 'Neither the record nor the hub knows this analysis'
  })
}
