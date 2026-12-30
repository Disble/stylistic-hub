import { createRoute, z } from '@hono/zod-openapi'
import { problemResponse } from '../problem'
import { refused, security } from './api-v1.constants'
import { json } from './api-v1.helpers'

/** Protected by the same path scope as a question, without invoking its model. */
export const inquiryAvailabilityRoute = createRoute({
  method: 'get',
  path: '/inquiries/availability',
  security,
  summary: 'Check access to editorial inquiries without sending text',
  responses: {
    200: json(z.object({ available: z.literal(true) }), 'The caller can ask questions'),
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
/** The first question, with the card and the excerpt the conversation keeps. */
const snapshot = z.strictObject({
  question,
  card: z.discriminatedUnion('type', [
    card.extend({ type: z.literal('track-change'), suggestedText: excerpt }),
    card.extend({ type: z.literal('comment-only') })
  ]),
  surrounding: z.strictObject({ before: excerpt, after: excerpt }),
  allowWeb: z.literal(true).optional()
})
/** A first question or the next one of a conversation. */
const request = z
  .union([snapshot, z.strictObject({ question, threadId, allowWeb: z.literal(true).optional() })])
  .openapi('InquiryRequest')
/** One source the answer cites, numbered within its turn and only http or https. */
const source = z.object({
  number: z.number().int().positive(),
  title: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  kind: z.enum(['specialist', 'web']),
  consultedAt: z.string().optional()
})
/** One tool call the investigator made while answering. */
const activity = z.object({
  tool: z.string(),
  query: z.string(),
  outcome: z.enum(['ok', 'error']),
  durationMs: z.number()
})
/** The answer, the conversation to continue and the optional sources, activity and web suggestion of the turn. */
const reply = z
  .object({
    threadId,
    answer: z.string(),
    sources: z.array(source).optional(),
    activity: z.array(activity).optional(),
    webSuggested: z.literal(true).optional()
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
    413: problemResponse('Request too large')
  }
})
