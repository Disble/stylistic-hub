import { z } from 'zod'

/** What model requests cost: money, tokens of every kind and how many requests. */
const UsageSchema = z.object({ cost: z.number(), tokens: z.number(), requests: z.number().int() })

/** The suggestion an experiment starts from, with where it was made. */
const ProblemSchema = z.object({
  suggestionId: z.string(),
  analysisId: z.string(),
  chunkId: z.string(),
  part: z.number().int()
})

/** An experiment as the store keeps it. */
const ExperimentSchema = z.object({
  id: z.string(),
  name: z.string(),
  state: z.enum(['open', 'closed']),
  problem: ProblemSchema.nullable(),
  question: z
    .string()
    .nullable()
    .default(null)
    .describe('What the agent wants to find out; null until it says (older servers omit it).'),
  createdAt: z.string(),
  updatedAt: z.string()
})

/** An experiment on the list, with what its tests add up to. */
export const ExperimentSummarySchema = ExperimentSchema.extend({
  testsRun: z.number().int().describe('The tests started: running, done or failed.'),
  planned: z.number().int().describe('The tests waiting for the user to start them.'),
  cost: z.number().describe('What the finished tests spent.'),
  kept: z
    .string()
    .nullable()
    .describe('What a closed experiment kept: the headline of its newest Conclusion card; null when none.')
})

/** What a replayed part came to, in counts, set against what the author did with the recorded one. */
const ComparisonSchema = z.object({
  watched: z.object({ repeated: z.boolean(), sameReplacement: z.boolean() }).nullable(),
  accepted: z.number().int(),
  acceptedLost: z.number().int(),
  sameReplacement: z.number().int(),
  rejected: z.number().int(),
  rejectedBack: z.number().int(),
  totalBefore: z.number().int(),
  totalNow: z.number().int(),
  added: z.array(z.record(z.string(), z.unknown())),
  label: z.enum(['normal', 'doubtful', 'worse']).nullable()
})

/** One test of an experiment. */
export const TestSchema = z.object({
  id: z.string(),
  experimentId: z.string(),
  analysisId: z.string(),
  parts: z.array(z.object({ chunkId: z.string(), part: z.number().int() })),
  edits: z.array(z.object({ pass: z.string(), old: z.string(), new: z.string() })),
  watchedSuggestionId: z.string().nullable(),
  expects: z
    .string()
    .nullable()
    .default(null)
    .describe('What the agent expects the test to show; null when it said nothing (older servers omit it).'),
  state: z.enum(['planned', 'running', 'done', 'failed']),
  estimate: UsageSchema,
  result: UsageSchema.extend({
    parts: z.array(
      z.object({
        chunkId: z.string(),
        part: z.number().int(),
        comparison: ComparisonSchema,
        fromCurrent: z.array(z.enum(['genre', 'instructions']))
      })
    )
  }).nullable(),
  error: z.string().nullable(),
  createdAt: z.string(),
  finishedAt: z.string().nullable()
})

/** One experiment with its tests, the newest last. */
export const ExperimentDetailSchema = ExperimentSchema.extend({ tests: z.array(TestSchema) })

/** What opening an experiment from the hub sends: a name and the suggestion of the hub it starts from; unknown fields are refused. */
export const OpenExperimentBodySchema = z
  .object({
    name: z.string().trim().min(1).describe('The experiment’s name.'),
    suggestionId: z.string().min(1).describe('The suggestion of the hub the experiment starts from.')
  })
  .strict()

/** What opening an experiment answers: its id, which is what the hub needs to open its page. */
export const ExperimentCreatedSchema = z.object({ id: z.string() })
