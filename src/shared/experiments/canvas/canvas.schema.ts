import { z } from 'zod'

/** The most characters the title of a card the agent builds may have. */
const BUILT_TITLE_MAX = 120

/** The most characters the HTML of a card the agent builds may have: about 100 kB, which a card never needs to exceed. */
const BUILT_HTML_MAX = 100_000

/** A card that shows a stored test names it: the card draws from the test, never from numbers the agent typed. */
const TestRef = z.object({ testId: z.string().min(1).describe('The id of a test of this experiment.') })

/** The data each prebuilt card takes, by the name the agent asks for it with. */
const CARD_DATA = {
  requirements: z.object({
    items: z
      .array(
        z.object({
          text: z.string().min(1).describe('One requirement, in a line.'),
          met: z.boolean().optional().describe('Whether the tests show it met; leave out until measured.')
        })
      )
      .min(1)
  }),
  replay_plan: TestRef,
  progress: TestRef,
  result: TestRef,
  text_before_now: TestRef.extend({
    chunkId: z.string().min(1),
    part: z
      .number()
      .int()
      .min(0)
      .describe('A part of the test, as `chunkId` and `part` name it in its definition.')
  }),
  choose_one: z.object({
    question: z.string().min(1),
    options: z
      .array(z.string().min(1))
      .min(2)
      .refine((options) => new Set(options).size === options.length, 'The options must differ.')
  }),
  built: z.object({
    title: z.string().min(1).max(BUILT_TITLE_MAX).describe('The title in the header of the card.'),
    html: z
      .string()
      .min(1)
      .max(BUILT_HTML_MAX)
      .describe(
        `The body of the card: an HTML document written for it, at most ${BUILT_HTML_MAX.toLocaleString('en-US')} characters. It is drawn in a frame with no scripts, no network and no forms, so write markup and inline CSS only, and images as data: URLs.`
      )
  }),
  conclusion: z.object({
    headline: z.string().min(1).describe('What was kept, in a line.'),
    text: z.string().min(1).describe('Why, in a sentence or two.'),
    testIds: z.array(z.string().min(1)).describe('The tests it rests on.')
  })
} as const

/** One variant of a card's content, by kind: its kind and the data of that kind. */
const CONTENT = {
  requirements: z.object({ kind: z.literal('requirements'), data: CARD_DATA.requirements }),
  replay_plan: z.object({ kind: z.literal('replay_plan'), data: CARD_DATA.replay_plan }),
  progress: z.object({ kind: z.literal('progress'), data: CARD_DATA.progress }),
  result: z.object({ kind: z.literal('result'), data: CARD_DATA.result }),
  text_before_now: z.object({ kind: z.literal('text_before_now'), data: CARD_DATA.text_before_now }),
  choose_one: z.object({ kind: z.literal('choose_one'), data: CARD_DATA.choose_one }),
  built: z.object({ kind: z.literal('built'), data: CARD_DATA.built }),
  conclusion: z.object({ kind: z.literal('conclusion'), data: CARD_DATA.conclusion })
} as const

/** What a card draws, by kind: the shape the agent gives to place a card or to change its data. */
export const CardContentSchema = z.discriminatedUnion('kind', [
  CONTENT.requirements,
  CONTENT.replay_plan,
  CONTENT.progress,
  CONTENT.result,
  CONTENT.text_before_now,
  CONTENT.choose_one,
  CONTENT.built,
  CONTENT.conclusion
])

/** Where a card goes and how big it is, in canvas pixels; each is optional. */
export const PlacementSchema = z.object({
  x: z.number().describe('Left edge. Left out, the card goes in the next free place of a grid.').optional(),
  y: z.number().describe('Top edge.').optional(),
  w: z.number().min(120).max(1200).describe('Width; each kind has a default.').optional(),
  h: z.number().min(80).max(1600).describe('Minimum height; each kind has a default.').optional()
})

/** The fields every card has once stored: its place and size, always set, and when it was written. */
const CardBase = PlacementSchema.required().extend({
  id: z.string(),
  experimentId: z.string(),
  choice: z.string().nullable().describe('What the user picked on a "Choose one" card; null before.'),
  comment: z.string().nullable().describe('What the user wrote on this card for the agent; null before.'),
  createdAt: z.string(),
  updatedAt: z.string()
})

/** One card as the hub stores it. */
export const CanvasCardSchema = z.discriminatedUnion('kind', [
  CardBase.extend(CONTENT.requirements.shape),
  CardBase.extend(CONTENT.replay_plan.shape),
  CardBase.extend(CONTENT.progress.shape),
  CardBase.extend(CONTENT.result.shape),
  CardBase.extend(CONTENT.text_before_now.shape),
  CardBase.extend(CONTENT.choose_one.shape),
  CardBase.extend(CONTENT.built.shape),
  CardBase.extend(CONTENT.conclusion.shape)
])

/** The cards of an experiment's canvas, oldest first. */
export const CanvasSchema = z.object({ cards: z.array(CanvasCardSchema) })

/** What the user sends to pick an option of a "Choose one" card. */
export const ChoiceBodySchema = z.object({ choice: z.string().min(1) })

/** The most characters a comment on a card may have. */
const COMMENT_MAX = 2000

/** What the user sends to comment on a card: the whole comment, which replaces the one before. */
export const CommentBodySchema = z.object({ comment: z.string().min(1).max(COMMENT_MAX) })
