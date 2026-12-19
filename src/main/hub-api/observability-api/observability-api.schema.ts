import { z } from 'zod'
import { pageOf, rowsOf } from './observability-api.helpers'

/** The cases a suggestion declares. */
const CaseSchema = z.enum(['error', 'mejora', 'variante'])

/** What the author did with a suggestion. */
const DecisionSchema = z.enum(['accept', 'reject'])

/** The status of an analysis. */
const StatusSchema = z.enum(['running', 'completed', 'partial', 'failed', 'canceled'])

/** Who wrote a suggestion. */
const OriginSchema = z.enum(['model', 'static']).nullable()

/** A text that may be missing from the record. */
const text = z.string().nullable()

/** A number that may be missing from the record. */
const count = z.number().nullable()

/** The tokens, cost and suggestions that analyses, requests and breakdown rows all report. */
const spend = { tokens: z.number(), cost: z.number(), suggestions: z.number().int() }

/** What the author decided on the suggestions of something, by the latest decision of each. */
const verdicts = { accepted: z.number().int(), rejected: z.number().int() }

/** A document as the hub knows it; its title is null when the hub no longer has the document. */
const document = { documentKey: text, documentTitle: text }

/** A suggestion's category, severity and body, as the record keeps them. */
const suggested = { category: z.string(), severity: z.string(), body: z.record(z.string(), z.unknown()) }

/** What the model requests of a period used, and the suggestions they produced. */
export const TotalsSchema = z.object({
  requests: z.number().int(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  cacheReadTokens: z.number(),
  cacheWriteTokens: z.number(),
  reasoningTokens: z.number(),
  cost: z.number(),
  suggestions: z.number().int(),
  ...verdicts,
  analyses: z.number().int()
})

/** The figures of one value of a breakdown, for one period. */
const FiguresSchema = z.object({
  requests: z.number().int(),
  accepted: z.number().int(),
  rejected: z.number().int(),
  ...spend
})

/** The breakdown: one row per value, with the period before. */
export const BreakdownSchema = rowsOf(
  FiguresSchema.extend({
    key: text,
    title: text,
    step: text,
    firstSeen: text,
    lastSeen: text,
    previous: FiguresSchema.nullable()
  })
)

/** Tokens and cost per day. */
export const SeriesSchema = rowsOf(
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

/** The counts of a group of suggestions by what the author decided. */
const decided = { ...verdicts, notReviewed: z.number().int() }

/** The two figures a period is summed up by. */
const HeadlineSchema = z.object({
  acceptedShare: z.number().nullable(),
  suggestionsPerThousandWords: z.number().nullable()
})

/** The suggestions per week, analysis and category, with the headline of the period and the one before. */
export const AuthorSchema = z.object({
  weeks: z.array(z.object({ week: z.string(), ...decided })),
  analyses: z.array(
    z.object({
      analysisId: z.string(),
      startedAt: z.string(),
      words: z.number().int(),
      suggestions: z.number().int()
    })
  ),
  categories: z.array(z.object({ category: z.string(), suggestions: z.number().int(), ...decided })),
  headline: HeadlineSchema,
  previous: HeadlineSchema.nullable()
})

/** A page of analyses. */
export const AnalysesSchema = pageOf(
  z.object({
    analysisId: z.string(),
    startedAt: text,
    status: StatusSchema.nullable(),
    ...document,
    parts: z.number().int(),
    requests: z.number().int(),
    durationMs: z.number().int(),
    ...verdicts,
    ...spend
  })
)

/** A page of requests to the model. */
export const RequestsSchema = pageOf(
  z.object({
    id: z.string(),
    analysisId: text,
    startedAt: z.string(),
    ...document,
    step: text,
    part: z.number().int().nullable(),
    model: text,
    promptVersion: text,
    preview: text,
    durationMs: z.number().int(),
    rejected: z.number().int(),
    ...spend
  }),
  { cost: z.number(), tokens: z.number(), suggestions: z.number().int(), rejected: z.number().int() }
)

/** A page of suggestions. */
export const SuggestionsSchema = pageOf(
  z.object({
    id: z.string(),
    analysisId: z.string(),
    suggestedAt: text,
    case: CaseSchema.nullable(),
    origin: OriginSchema,
    ...suggested,
    step: text,
    part: z.number().int(),
    decision: DecisionSchema.nullable(),
    ...document
  }),
  { requests: z.number().int(), analyses: z.number().int() }
)

/** One step of an analysis, with every column the record keeps. */
const SpanSchema = z.object({
  id: z.string(),
  kind: z.enum(['model', 'local']),
  startedAt: z.string(),
  endedAt: z.string(),
  fastTier: z.boolean().nullable(),
  analysisId: text,
  chunkId: text,
  documentKey: text,
  step: text,
  firstTokenAt: text,
  provider: text,
  model: text,
  promptVersion: text,
  responseId: text,
  stopReason: text,
  error: text,
  system: text,
  input: text,
  output: text,
  part: count,
  inputTokens: count,
  outputTokens: count,
  cacheReadTokens: count,
  cacheWriteTokens: count,
  reasoningTokens: count,
  cost: count,
  inputCost: count,
  outputCost: count,
  cacheReadCost: count,
  cacheWriteCost: count
})

/** One analysis with its steps in time order and the suggestions it produced. */
export const AnalysisDetailSchema = z.object({
  analysisId: z.string(),
  status: StatusSchema.nullable(),
  ...document,
  spans: z.array(SpanSchema),
  suggestions: z.array(
    z.object({
      id: z.string(),
      spanId: text,
      chunkId: z.string(),
      part: z.number().int(),
      position: z.number().int(),
      case: CaseSchema.nullable(),
      origin: OriginSchema,
      ...suggested,
      decision: DecisionSchema.nullable()
    })
  )
})
