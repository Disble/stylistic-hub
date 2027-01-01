import { z } from '@hono/zod-openapi'
import type { AnalysisPass } from '../../analysis/analysis'
import { CardContentSchema, PlacementSchema } from '../../../shared/experiments'

/** Who the endpoint says it is when a client initializes. */
export const MCP_SERVER_INFO = { name: 'stylistic-hub-observability', version: '1' } as const

/** The tools of the endpoint, one per read of the record, by name, described for the agent that picks among them. */
export const MCP_TOOL_DESCRIPTIONS = {
  totals:
    'Totals of what the hub asked the models and what came back, over a period: model requests, tokens by kind, cost, suggestions, and how many the author accepted or rejected. Every filter is optional.',
  breakdown:
    'The same figures grouped by step, model, document, prompt version or suggestion case, category or severity (the required `by`), one row per value, largest token use first, each with the previous period of equal length to compare.',
  series:
    'Tokens and cost per day (in the time zone of the computer) over a period, oldest day first, with the cost split by kind of token: input, cache read and output.',
  analyses:
    'A page of analyses, newest first, each with its document, status, number of model requests, tokens, cost and suggestions. `search` keeps those where any step received or answered that text.',
  requests:
    'A page of model requests, newest first (or longest first), each with its step, model, prompt version, a preview of the text the model received, duration, tokens, cost and how many suggestions it wrote and the author rejected.',
  suggestions:
    "A page of suggestions, newest first, each with its case, category, severity, the step and part that wrote it, its body and the author's latest decision. Also says how many model requests and analyses all the matching suggestions come from.",
  analysis:
    'One analysis: every step in time order with everything the record keeps, except that its system prompt, input and output are given as their length in characters (`textLengths`), and the suggestions it produced, each with its decision. Read a text with `text`. For the record of an experiment test, use `test_record`. Fails when nothing was recorded for the id.',
  text: "One long text of one step, as it was: its `system` prompt, its `input` or its `output`, plain text. With `analysisId` and `spanId` (a step's `id` in `analysis`) it answers that step of that analysis, as before. With `spanId` alone it answers a model step that belongs to no analysis (a `feedback` or a `profile-chat` request), only while the experiments switch is on and only for the steps a test can send again (`profile-update`, `feedback` or a text-only `profile-chat`); it refuses a step of an analysis (read that one with its `analysisId`), an unknown step, a step of another kind, a failed request, one that carried pictures the record does not keep, and a `profile-chat` recorded before the record kept whether it carried pictures. For a step of an experiment test, read its text with `test_record`. It spends nothing, and reading a text does not mean the step can be sent again. Fails when nothing was recorded for the analysis or it has no such step."
} as const

/** The long texts of a step that `analysis` gives as lengths and `text` answers one at a time. */
export const LONG_TEXTS = ['system', 'input', 'output'] as const

/** The tools of the experiments, by name, described for the agent that picks among them and for the user it must ask. */
export const EXPERIMENT_TOOL_DESCRIPTIONS = {
  experiments:
    'The experiments of the hub, the one changed last first, each with its name, state and the suggestion it started from, if any. Read-only.',
  experiment:
    'One experiment with its tests, the newest last: each test with its parts (or the `spanId` of the recorded model step it sends again), the prompt edits, its state (`planned`, `running`, `done` or `failed`), its estimate, and once done its result: for each part the counts against what the author accepted and rejected, or for a test of one step the answer `before` and `after` with each side’s model and no verdict, and what the test spent. For a test’s own steps and every suggestion it produced, read `test_record` with its id. A planned test starts when the user confirms it in the hub: read this again later to see it `running`, then `done` or `failed`. Fails when there is no such experiment. Read-only.',
  test_record:
    'One test’s whole record, in the shape `analysis` answers a recorded analysis: its steps in time order with their system prompt, input and output given as their length in characters (`textLengths`), and every suggestion the test produced, with the author’s decision. Use it after a test runs to see what the model received and answered and which suggestions came back; read the test’s state and result with `experiment`. A test that has not run answers an empty record, while one that is running or failed may hold only the steps recorded so far. Fails for an unknown test. Give `spanId` and `text` (`system`, `input` or `output`) as well to read that one long text of one of its steps, plain text, as `text` does for an analysis; that fails when the test has no such step. Read-only: it launches nothing, spends nothing and changes nothing.',
  experiment_open:
    'Opens a new experiment with a name. Give `suggestionId` (a suggestion of the hub) to start it from that suggestion: the hub then reads where it was made. Give `question`, what you want to find out, in one sentence: the hub shows it at the top of the experiment. Fails when the hub has no such suggestion.',
  experiment_question:
    'Sets the `question` of an experiment, what you want to find out, in one sentence, replacing the one before: the hub shows it at the top of the experiment. Use it on an experiment the user opened in the hub, which starts with no question. It spends nothing and changes no test. Fails when there is no such experiment.',
  test_plan:
    "Plans a test of an experiment. Either a replay of parts of a recorded analysis: take `parts` from `analysis` (`chunkId` and `part`) or pass 'all' for every part the record holds, with `edits` for a pass (`instructions` or `correction`). Or one recorded model step sent again by its `spanId` (a model request of `requests`, or a step's `id` in `analysis`, of `profile-update`, `feedback` or `profile-chat`): it keeps that step's own recorded system text and prompt and today's answer schema, its edits name no pass, and it stores the answer before and after with no verdict. Never give `analysisId` and `parts` together with `spanId`, and `watchedSuggestionId` only goes with parts. It launches nothing and spends nothing: it stores the test as `planned` and returns the cost the record holds for the recorded model requests of what it replays (`estimate`: cost, tokens, requests), or refuses a step the record cannot send again. The user confirms in the hub, seeing that estimate, and only then does the test start; tell the user to open it there, then read its outcome with `experiment`. Each edit replaces text and must match something. Give `expects`, what you expect the test to show, in one or two sentences: the hub shows it beside the plan so the user can weigh it before starting.",
  test_repeat:
    'Plans a new test with the same definition as an earlier one, and a fresh estimate. It launches nothing and spends nothing: the user confirms in the hub, seeing the estimate, and only then does it start. Read its outcome with `experiment`. Use it again for a test that already ran: a test is never run twice.',
  canvas:
    "The cards on an experiment's canvas, oldest first, each with its id, kind, place and size, its data and, on a `choose_one` card, the `choice` the user made in the hub (null until they do) and, on any card, the `comment` the user wrote on it for you (null until they do; one per card, the last one replaces the one before). Read this again to see what the user picked or wrote: there is no chat and no reply is shown in the hub. Read-only.",
  canvas_place:
    "Places a card on the experiment's canvas, which the user sees in the hub and which is saved with the experiment. `content` is the card's `kind` and its `data`: `requirements` (`items`: lines, each with `met` once measured), `replay_plan` (`testId`: the plan of a planned test, with its estimate and the button that starts it, which only the user presses), `progress` (`testId`: how the test goes), `result` (`testId`: the counts of a finished test), `text_before_now` (`testId`, `chunkId`, `part`: what changed in one replayed part), `choose_one` (`question` and `options`: the user picks one in the hub), `built` (`title` and `html`: a view you write yourself, drawn in the same card frame with a \"Built by your agent\" badge; `html` is a document of at most 100,000 characters, shown in a sandboxed frame with the hub's fonts and colors: no scripts, no network, no forms and no links out, so write markup and inline CSS, and images only as `data:` URLs), `conclusion` (`headline`, `text` and the `testIds` it rests on). A card that shows a test draws every number from the stored test, never from anything given here. `x`, `y`, `w` and `h` are in canvas pixels and optional: left out, the card goes in the next free place of a grid. Fails for a test that is not in this experiment.",
  canvas_change:
    "Changes a card: move or resize it (`x`, `y`, `w`, `h`), or replace its `content` with new data of the same kind. Changing the data of a `choose_one` card clears the user's choice. Last write wins: read `canvas` first if the user may have changed something. Fails for a card that is not there or content of another kind.",
  canvas_remove: 'Removes a card from the canvas. Fails when there is no such card.'
} as const

/** The passes of the correction of a part whose prompt a test may edit. */
const EDITABLE_PASSES = ['instructions', 'correction'] as const satisfies readonly AnalysisPass[]

/** A sentence the agent writes for the user to read in the hub, trimmed; a blank one is refused. */
const SENTENCE = z.string().trim().min(1)

/** One change a plan may carry: the pass it edits for a test of parts, or no pass for a recorded step. */
const PLAN_EDIT = z.object({
  pass: z.enum(EDITABLE_PASSES).optional(),
  old: z.string().min(1),
  new: z.string()
})

/** The text the part plan has always answered for a missing `analysisId` (zod's own). */
const ANALYSIS_ID_MISSING = 'Invalid input: expected string, received undefined'

/** The text the part plan has always answered for missing `parts` (zod's own). */
const PARTS_MISSING = 'Invalid input'

/** The text a part edit without `pass`, or with one outside the two passes, has always answered (zod's own). */
const PASS_OPTION = 'Invalid option: expected one of "instructions"|"correction"'

/** The parts of a recorded analysis a plan may name. */
const PLAN_PARTS = z.union([
  z.literal('all'),
  z.array(z.object({ chunkId: z.string().min(1), part: z.number().int().min(0) })).min(1)
])

/** The arguments of the experiment tools. */
export const EXPERIMENT_INPUTS = {
  experiment: z.object({ id: z.string().min(1) }),
  testRecord: z
    .object({
      testId: z.uuid(),
      spanId: z.string().min(1).optional(),
      text: z.enum(LONG_TEXTS).optional()
    })
    .superRefine((value, ctx) => {
      if ((value.spanId === undefined) !== (value.text === undefined))
        ctx.addIssue({
          code: 'custom',
          path: [value.spanId === undefined ? 'spanId' : 'text'],
          message:
            'Give `spanId` and `text` together to read one text of a step, or neither for the whole record.'
        })
    }),
  open: z.object({
    name: z.string().min(1),
    question: SENTENCE.optional(),
    suggestionId: z.string().min(1).optional()
  }),
  question: z.object({ question: SENTENCE, experimentId: z.string().min(1) }),
  plan: z
    .object({
      experimentId: z.string().min(1),
      analysisId: z.string().min(1).optional(),
      parts: PLAN_PARTS.optional(),
      spanId: z.string().min(1).optional(),
      edits: z.array(PLAN_EDIT).optional(),
      watchedSuggestionId: z.string().min(1).optional(),
      expects: SENTENCE.optional()
    })
    .superRefine((value, ctx) => {
      if (value.spanId !== undefined) {
        if (value.analysisId !== undefined || value.parts !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: ['spanId'],
            message:
              'Give `spanId` alone to send one recorded model step again, or `analysisId` and `parts` for parts of an analysis: never both.'
          })
        if (value.watchedSuggestionId !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: ['watchedSuggestionId'],
            message:
              '`watchedSuggestionId` belongs to a test of parts, never to a test of one recorded model step.'
          })
        return
      }
      // A part plan without them answers the same text its schema always did: zod's own for a missing field.
      if (value.analysisId === undefined)
        ctx.addIssue({ code: 'custom', path: ['analysisId'], message: ANALYSIS_ID_MISSING })
      if (value.parts === undefined) ctx.addIssue({ code: 'custom', path: ['parts'], message: PARTS_MISSING })
    })
    .superRefine((value, ctx) => {
      const span = value.spanId !== undefined
      for (const [index, edit] of (value.edits ?? []).entries()) {
        if (span && edit.pass !== undefined)
          ctx.addIssue({
            code: 'custom',
            path: ['edits'],
            message:
              'An edit of one recorded model step names no `pass`: it changes that step’s own system text and prompt.'
          })
        if (!span && edit.pass === undefined)
          ctx.addIssue({ code: 'custom', path: ['edits', index, 'pass'], message: PASS_OPTION })
      }
    }),
  test: z.object({ testId: z.string().min(1) }),
  canvas: z.object({ experimentId: z.string().min(1) }),
  place: PlacementSchema.extend({ experimentId: z.string().min(1), content: CardContentSchema }),
  change: PlacementSchema.extend({ cardId: z.string().min(1), content: CardContentSchema.optional() }),
  card: z.object({ cardId: z.string().min(1) })
} as const
