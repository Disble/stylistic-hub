import { z } from 'zod'

/** The fallback envelope dlexa prints with exit status 0 when it could not answer; every value is text. */
export const dlexaFallbackSchema = z.object({ kind: z.string() }).catchall(z.string())

/** One RAE entry as `dlexa --format json <section>` prints it, reduced to the fields the adapter reads. */
const entrySchema = z
  .object({
    Headword: z.string(),
    Content: z.string(),
    URL: z.string(),
    Article: z
      .object({
        Dictionary: z.string(),
        Lemma: z.string(),
        CanonicalURL: z.string(),
        Citation: z.object({ ConsultedAt: z.string() }).partial()
      })
      .partial()
  })
  .partial()

/** One problem dlexa reports inside a lookup answer. */
const problemSchema = z.object({
  code: z.string(),
  message: z.string(),
  source: z.string().optional(),
  severity: z.string().optional()
})

/** The PascalCase lookup answer of `dlexa --format json <section>`. */
export const dlexaLookupSchema = z.object({
  Entries: z.array(entrySchema).nullable(),
  Problems: z.array(problemSchema).nullable().optional()
})

/** One search candidate of `dlexa --format json search`, with its lowercase JSON fields. */
const candidateSchema = z
  .object({
    title: z.string(),
    display_text: z.string(),
    article_key: z.string(),
    snippet: z.string(),
    next_command: z.string(),
    url: z.string()
  })
  .partial()

/** The mixed-case search answer of `dlexa --format json search`. */
export const dlexaSearchSchema = z.object({
  Outcome: z.enum(['results', 'no_results']),
  Candidates: z.array(candidateSchema).nullable()
})

/** A parsed fallback envelope. */
export type DlexaFallback = z.infer<typeof dlexaFallbackSchema>

/** A parsed search candidate. */
export type DlexaCandidate = z.infer<typeof candidateSchema>

/** A parsed lookup entry. */
export type DlexaLookupEntry = z.infer<typeof entrySchema>

/** A parsed lookup problem. */
export type DlexaProblem = z.infer<typeof problemSchema>
