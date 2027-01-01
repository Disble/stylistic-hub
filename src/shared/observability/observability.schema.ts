import { z } from 'zod'

/** What the model requests of a period used, and the suggestions they produced. */
export const ObservabilityTotalsSchema = z.object({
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
  analyses: z.number().int().describe('The analyses the filters leave.')
})

/** Tokens and cost per day (in the computer's time zone) with a model request. */
export const ObservabilitySeriesSchema = z.object({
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

/** What the author of a text wants to see of the suggestions: the counts by what was decided, and the headline. */
const DecisionCountsShape = {
  accepted: z.number().int(),
  rejected: z.number().int(),
  notReviewed: z.number().int().describe('Suggestions with no decision yet.')
}

/** The two figures a period is summed up by. */
const HeadlineSchema = z.object({
  acceptedShare: z
    .number()
    .nullable()
    .describe('Accepted over accepted plus rejected; null when none was reviewed.'),
  suggestionsPerThousandWords: z
    .number()
    .nullable()
    .describe(
      'Suggestions of the listed analyses per 1,000 words of their text; null when they have no words.'
    )
})

/** The suggestions per week, analysis and category, and the headline of the period and of the one before. */
export const ObservabilityAuthorSchema = z.object({
  weeks: z.array(
    z.object({
      week: z.string().describe('The Monday that starts the week, `YYYY-MM-DD`.'),
      ...DecisionCountsShape
    })
  ),
  analyses: z.array(
    z.object({
      analysisId: z.string(),
      startedAt: z.string(),
      words: z.number().int().describe('Runs of non-space characters in the text of its parts.'),
      suggestions: z.number().int()
    })
  ),
  categories: z.array(
    z.object({ category: z.string(), suggestions: z.number().int(), ...DecisionCountsShape })
  ),
  headline: HeadlineSchema,
  previous: HeadlineSchema.nullable().describe(
    'The same figures for the period of equal length just before `from`; null when `from` or `to` is left out.'
  )
})

/** A text column the recorded step may lack. */
const text = z.string().nullable()

/** A numeric column the recorded step may lack, including fractional costs. */
const count = z.number().nullable()

/** One step of an analysis, with every column the record keeps. */
export const SpanSchema = z.object({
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
