import { createRoute, z } from '@hono/zod-openapi'
import { problemResponse } from '../problem'
import { ProblemSchema } from '../problem/problem.constants'
import { refused, security } from './api-v1.constants'
import { json } from './api-v1.helpers'

/** The problem of a failed inquiry model call: quota exhausted or provider unreachable. */
const ProviderProblemSchema = ProblemSchema.extend({
  code: z.enum(['quota', 'connection'])
}).openapi('ProviderProblem')

/** The content of a provider problem response, apart from the shared Problem schema so its `code` enum never grows there. */
const providerProblemContent = {
  content: { 'application/problem+json': { schema: ProviderProblemSchema } }
}

/** One usable model the composer may offer: its `provider/model` id, its name and its provider’s display name. */
const inquiryModel = z.object({ id: z.string(), name: z.string(), provider: z.string().optional() })
/** What the server can do for an editorial question and what the composer may offer. */
const inquiryAvailability = z.object({
  available: z.literal(true),
  progress: z.literal(true),
  alternatives: z.literal(true),
  proposalText: z.literal(true),
  models: z.array(inquiryModel).optional(),
  defaultModel: z.string().nullable().optional()
})
/** Protected by the same path scope as a question, without invoking its model. */
export const inquiryAvailabilityRoute = createRoute({
  method: 'get',
  path: '/inquiries/availability',
  security,
  summary: 'Check access to editorial inquiries without sending text',
  responses: {
    200: json(inquiryAvailability, 'The caller can ask questions, the usable models and the default one'),
    401: refused[401]
  }
})

/** The id a client gives one question to follow its live steps; new for each question. */
const progressId = z.string().regex(/^[A-Za-z0-9-]{16,64}$/)
/** One step of a question, its state, duration so far and short plain result. */
const inquiryStep = z
  .object({
    kind: z.enum(['read_card', 'search_rae', 'read_rae_entry', 'search_web', 'write_answer']),
    state: z.enum(['running', 'ok', 'error']),
    durationMs: z.number(),
    query: z.string().optional(),
    result: z.string().optional()
  })
  .openapi('InquiryStep')
/** The live or final steps of one question. */
export const inquiryProgressRoute = createRoute({
  method: 'get',
  path: '/inquiries/progress/{progressId}',
  security,
  summary: 'Read the live steps and answer text so far of one editorial question',
  request: { params: z.object({ progressId }) },
  responses: {
    200: json(
      z.object({
        steps: z.array(inquiryStep),
        partial: z.string().optional()
      }),
      'The steps so far, empty for an unknown id, and the answer text while it is being written'
    ),
    400: refused[400],
    401: refused[401]
  }
})

/** Stops one running question; an unknown or finished id is still accepted. */
export const inquiryStopRoute = createRoute({
  method: 'delete',
  path: '/inquiries/progress/{progressId}',
  security,
  summary: 'Stop the editorial question with this progress id, if it is still running',
  request: { params: z.object({ progressId }) },
  responses: {
    204: { description: 'Stopped, or nothing was running under that id' },
    400: refused[400],
    401: refused[401]
  }
})

/** What the author asks. */
const question = z.string().trim().min(1).max(4000)
/** The conversation, as the first answer named it. */
const threadId = z.uuid()
/** A piece of the author's text, never a whole document. */
const excerpt = z.string().max(16000)
/** What every suggestion carries, whatever its type. */
const card = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{16}$/i),
  context: excerpt.min(1),
  anchor: excerpt.min(1),
  original: excerpt.optional(),
  justification: excerpt,
  category: z.string().min(1).max(256),
  severity: z.enum(['low', 'medium', 'high']).optional()
})
/** Optional fields a question may add besides its web permission: progress id, a model and alternatives. */
const questionExtras = {
  progressId: progressId.optional(),
  model: z.string().min(1).max(200).optional(),
  alternatives: z.literal(true).optional()
}
/** The first question, with the card and the excerpt the conversation keeps, as published. */
const snapshot = z.strictObject({
  question,
  card: z.discriminatedUnion('type', [
    card.extend({ type: z.literal('track-change'), suggestedText: excerpt }),
    card.extend({ type: z.literal('comment-only') })
  ]),
  surrounding: z.strictObject({ before: excerpt, after: excerpt }),
  allowWeb: z.literal(true).optional()
})
/** The next question of a conversation, as published. */
const followUp = z.strictObject({ question, threadId, allowWeb: z.literal(true).optional() })
/** The first published shape with the optional fields a question may add. */
const extendedSnapshot = snapshot.extend(questionExtras)
/** The next published shape with the optional fields a follow-up may add. */
const extendedFollowUp = followUp.extend({
  ...questionExtras,
  currentText: excerpt.optional()
})
/** The request with only the extended shapes, which words a refusal as it always has. */
const extendedRequest = z.union([extendedSnapshot, extendedFollowUp])
/** A first question or the next one of a conversation: the published shapes and the extended named ones. */
const request = z
  .union(
    [
      snapshot,
      followUp,
      extendedSnapshot.openapi('InquirySnapshot'),
      extendedFollowUp.openapi('InquiryFollowUp')
    ],
    {
      error: (issue) => {
        // The extended shapes accept everything the published ones do, so a refused request always fails them.
        const refused = extendedRequest.safeParse(issue.input) as { error: z.ZodError }
        return z.prettifyError(refused.error).replace(/^✖ /, '')
      }
    }
  )
  .openapi('InquiryRequest')
/** One source the answer cites, numbered within its turn and only http or https. */
const source = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  kind: z.enum(['specialist', 'web']),
  consultedAt: z.string().optional(),
  excerpt: z.string().optional()
})
/** One tool call the investigator made while answering. */
const activity = z.object({
  tool: z.string(),
  query: z.string(),
  outcome: z.enum(['ok', 'error']),
  durationMs: z.number()
})
/** One complete wording an answer offers in place of the card's passage. */
const alternativeOption = z.object({ intent: z.string(), text: z.string().max(2000) })
/** The optional structured alternatives an answer offers for the author to compare. */
const alternatives = z.object({
  title: z.string(),
  options: z.array(alternativeOption).min(1).max(3)
})
/** The answer, the conversation to continue and the optional alternatives, sources, activity and web suggestion. */
const reply = z
  .object({
    threadId,
    answer: z.string(),
    alternatives: alternatives.optional(),
    sources: z.array(source).optional(),
    activity: z.array(activity).optional(),
    webSuggested: z.literal(true).optional(),
    steps: z.array(inquiryStep).optional(),
    elapsedMs: z.number().optional()
  })
  .openapi('InquiryReply')

/** Follow-ups cannot replace the excerpt or supply their own model history. */
export const inquiryRoute = createRoute({
  method: 'post',
  path: '/inquiries',
  security,
  summary: 'Ask about a suggestion or continue its editorial conversation without resolving it',
  request: { body: { required: true, content: { 'application/json': { schema: request } } } },
  responses: {
    200: json(reply, 'The saved reply and conversation ID'),
    ...refused,
    404: problemResponse('Unknown conversation'),
    409: problemResponse('No model selected or another turn completed first'),
    413: problemResponse('Request too large'),
    429: {
      description: 'The model provider’s quota or usage limit is exhausted',
      ...providerProblemContent
    },
    502: {
      description: 'The hub could not reach the model provider or the connection dropped',
      ...providerProblemContent
    }
  }
})
