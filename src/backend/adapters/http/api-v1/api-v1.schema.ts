import { z } from '@hono/zod-openapi'
import {
  stylisticCommentOnlySuggestionSchema,
  stylisticTrackChangeSuggestionSchema
} from '../../../analysis/schemas'
import { DOCUMENT_GENRES } from '../../../profile/document-context'
import { CORRECTION_INSTRUCTIONS_MAX_LENGTH } from '../../../profile/preferences'
import {
  PROFILE_MAX_LENGTH,
  PROPOSAL_IMAGE_MAX_LENGTH,
  PROPOSAL_IMAGE_TYPES,
  PROPOSAL_MAX_IMAGES,
  PROPOSAL_REQUEST_MAX_LENGTH,
  TITLE_MAX_LENGTH
} from './api-v1.constants'

/** A document's id: the UUID the add-in keeps in the document's settings. */
export const DocumentIdSchema = z
  .uuid()
  .openapi({ description: 'The id the add-in stores in the Word document.' })

/** The genres a document can be written in. */
const GenreSchema = z.enum(DOCUMENT_GENRES).openapi('Genre')

/** A suggestion under the id the add-in writes into Word: 16 hex characters, unique for good. */
const SuggestionSchema = z
  .discriminatedUnion('type', [
    stylisticTrackChangeSuggestionSchema.extend({ id: z.string() }),
    stylisticCommentOnlySuggestionSchema.extend({ id: z.string() })
  ])
  .openapi('Suggestion')

/** One of the add-in's chunks within an analysis. */
const ChunkSchema = z
  .object({
    id: z.string(),
    status: z.enum(['queued', 'running', 'completed', 'failed', 'canceled']),
    suggestions: z.array(SuggestionSchema),
    dropped: z.number().int().openapi({
      description: 'Suggestions the hub discarded because their anchor is not in their context.'
    }),
    error: z
      .string()
      .optional()
      .openapi({ description: 'Why the chunk failed, with the provider’s own message.' })
  })
  .openapi('Chunk')

/** What a running part is doing: which correction pass, and which section of it. */
const ProgressSchema = z
  .object({
    // An extensible enum: a newer hub adds passes (`static-check` came after the other two), and a
    // client keeps showing the last pass it knew.
    pass: z.string().openapi({
      'x-extensible-enum': ['static-check', 'instructions', 'correction'],
      description:
        '`static-check` is the Quick checks, which use no model; `instructions` is the pass guided by the user’s preferences; `correction` is the correct-text pass.'
    }),
    section: z.enum(['reading', 'writing', 'checking']).openapi({
      description: 'What the model is doing in that pass, from its own streaming signals.'
    })
  })
  .openapi('AnalysisProgress')

/** An analysis and every chunk's state; poll it until `status` is no longer `running`. */
export const AnalysisSchema = z
  .object({
    id: z.uuid(),
    documentId: z.string(),
    status: z.enum(['running', 'completed', 'partial', 'failed', 'canceled']),
    chunks: z.array(ChunkSchema),
    profile: z.enum(['pending', 'updated', 'unchanged', 'failed']).openapi({
      description:
        'What became of the document’s style profile. It updates after the analysis settles, so it stays `pending` for a while once `status` is no longer `running`.'
    }),
    progress: ProgressSchema.nullable().optional().openapi({
      description:
        'Where a running analysis is, for display only: the least advanced running part. `null` when no part is running; absent in older hubs.'
    }),
    createdAt: z.string(),
    finishedAt: z.string().optional()
  })
  .openapi('Analysis')

/** A running analysis as the hub lists it: the analysis, and the title of its document. */
const RunningAnalysisSchema = AnalysisSchema.extend({
  documentTitle: z.string().nullable().openapi({
    description: 'The document’s title as the hub shows it; `null` when the document has none.'
  })
}).openapi('RunningAnalysis')

/** The running analyses, the most recently created first. */
export const RunningAnalysesSchema = z
  .object({ analyses: z.array(RunningAnalysisSchema) })
  .openapi('RunningAnalyses')

/** The only filter `GET /analyses` takes. */
export const RunningQuerySchema = z.object({ status: z.literal('running') })

/** A request to analyze a document; unknown fields are refused, as `PUT /preferences` does. */
export const AnalysisRequestSchema = z
  .object({
    genre: GenreSchema,
    title: z
      .string()
      .min(1)
      .max(TITLE_MAX_LENGTH)
      .optional()
      .openapi({ description: 'The Word document’s name. A title set in the hub is kept over it.' }),
    chunks: z
      .array(z.object({ id: z.string().min(1).max(64), text: z.string().min(1) }).strict())
      .min(1)
      .max(1000)
      .refine((chunks) => new Set(chunks.map((c) => c.id)).size === chunks.length, 'Chunk ids must be unique')
  })
  .strict()
  .openapi('AnalysisRequest')

/** The final proposal the author accepted or rejected when it differs from the initial suggestion. */
const FeedbackProposalSchema = z
  .object({
    text: z.string().max(16000),
    origin: z.enum(['alternative', 'author'])
  })
  .strict()
  .openapi('FeedbackProposal')

/** Feedback as the hub records it. */
export const FeedbackSchema = z
  .object({
    id: z.uuid(),
    suggestionId: z.string(),
    action: z.enum(['accept', 'reject']),
    comment: z.string().optional(),
    proposal: FeedbackProposalSchema.optional(),
    consulted: z.literal(true).optional(),
    status: z.enum(['pending', 'completed', 'failed']),
    outcome: z.enum(['updated', 'ignored', 'acknowledged']).optional(),
    summary: z.string().optional(),
    error: z.string().optional(),
    createdAt: z.string()
  })
  .openapi('Feedback')

/** The author's verdict on one suggestion. */
export const FeedbackRequestSchema = z
  .object({
    suggestionId: z.string().regex(/^[0-9a-f]{16}$/),
    action: z.enum(['accept', 'reject']),
    comment: z.string().max(4000).optional(),
    proposal: FeedbackProposalSchema.optional(),
    consulted: z.literal(true).optional()
  })
  .strict()
  .openapi('FeedbackRequest')

/** The user's standing correction instructions. */
export const PreferencesSchema = z
  .object({
    correctionInstructions: z.string().nullable(),
    correctionInstructionsMaxLength: z.number().int()
  })
  .openapi('Preferences')

/** The fast mode switch, and whether the chosen model has a faster tier to ask for. */
export const FastModeSchema = z
  .object({
    enabled: z.boolean(),
    supported: z.boolean(),
    model: z.string().nullable()
  })
  .openapi('FastMode')

/** The developer switches of the Settings screen. */
export const DeveloperSwitchesSchema = z
  .object({
    metrics: z.boolean().openapi({ description: 'Whether the Metrics screen is in the hub’s navigation.' }),
    experiments: z.boolean().openapi({
      description: 'Whether datasets and experiments are on, with the MCP tools that run tests.'
    })
  })
  .openapi('DeveloperSwitches')

/** What the hub knows of its agents: when the latest one called the MCP endpoint. */
export const AgentConnectionSchema = z
  .object({
    lastRequestAt: z.string().nullable().openapi({
      description:
        'The instant of the latest authenticated request to the MCP endpoint since the backend started, or null.'
    })
  })
  .openapi('AgentConnection')

/** The id the add-in writes into Word for a suggestion. */
const SuggestionIdSchema = z.string().regex(/^[0-9a-f]{16}$/)

/** A suggestion the task pane could not apply in Word; unknown fields are refused, as `PUT /preferences` does. */
export const ApplyFailureSchema = z
  .object({
    suggestionId: SuggestionIdSchema,
    documentId: DocumentIdSchema,
    reason: z.enum(['not-found', 'covered-by-existing-cc', 'command-error']).openapi({
      description:
        'Why it failed: the text was not found, an existing content control already covers it, or a Word command failed (then `stage` is `unknown` and `message` is the command error).'
    }),
    stage: z.enum(['context', 'anchor', 'unknown']).openapi({
      description:
        'Where the search failed: the context in the document body, or the anchor inside that context.'
    }),
    message: z.string().min(1).max(500),
    observedText: z
      .string()
      .max(4000)
      .optional()
      .openapi({ description: 'The text the task pane read around where the suggestion was expected.' }),
    rebasedContext: z.string().max(4000).optional().openapi({
      description:
        'The context as rebased in this batch, sent only when the task pane searched it after the stored context missed.'
    }),
    observedTextUnavailable: z.enum(['anchor-not-found', 'read-failed']).optional().openapi({
      description:
        'Why there is no `observedText`: the search did not locate the anchor, or reading the text failed. Only with `stage` `context`.'
    }),
    appliedBefore: z.array(SuggestionIdSchema).max(200).optional().openapi({
      description: 'The suggestions this batch applied successfully before this one, oldest first.'
    }),
    addinVersion: z.string().min(1).max(64),
    host: z
      .object({ platform: z.string().min(1).max(64), version: z.string().min(1).max(64) })
      .strict()
      .openapi({ description: 'Office.context.platform and the Office host version.' })
  })
  .strict()
  .refine(
    (failure) =>
      failure.observedTextUnavailable === undefined ||
      (failure.stage === 'context' && failure.observedText === undefined),
    {
      message: 'observedTextUnavailable comes only with stage context and no observedText',
      path: ['observedTextUnavailable']
    }
  )
  .openapi('ApplyFailure')

/** What the hub can do now. */
export const StatusSchema = z
  .object({
    version: z.string(),
    analysis: z.object({
      ready: z.boolean(),
      reason: z.string().optional(),
      model: z.object({ provider: z.string(), id: z.string(), name: z.string() }).optional()
    })
  })
  .openapi('Status')

/** The modules the hub serves, so a task pane can tell a newer version of itself is installed. */
export const ModulesSchema = z
  .object({
    modules: z.array(
      z.object({
        id: z.string(),
        version: z.string().openapi({ description: 'The `<Version>` of the module’s manifest.xml.' })
      })
    )
  })
  .openapi('Modules')

/** A document and its living style profile. */
export const DocumentSchema = z
  .object({
    id: z.string(),
    title: z
      .string()
      .nullable()
      .openapi({ description: 'The title set in the hub, else the Word name, else null.' }),
    genre: GenreSchema,
    profile: z.object({ markdown: z.string(), updatedAt: z.string().nullable() })
  })
  .openapi('Document')

/** Every document the hub has seen. */
export const DocumentListSchema = z.object({ documents: z.array(DocumentSchema) }).openapi('DocumentList')

/** A profile edited in the hub; unknown fields are refused, as `PUT /preferences` does. */
export const ProfileSaveSchema = z
  .object({
    markdown: z.string().max(PROFILE_MAX_LENGTH),
    expectedUpdatedAt: z.string().nullable().openapi({
      description: 'The `profile.updatedAt` the editor loaded; another value means it changed since.'
    })
  })
  .strict()
  .openapi('ProfileSave')

/** The profile open in the editor and what the user asks of it; unknown fields are refused. */
export const ProfileProposalRequestSchema = z
  .object({
    markdown: z
      .string()
      .max(PROFILE_MAX_LENGTH)
      .openapi({ description: 'The Markdown the editor has open now.' }),
    request: z.string().min(1).max(PROPOSAL_REQUEST_MAX_LENGTH).openapi({
      description: 'What the user asks for, in their own words.'
    })
  })
  .strict()
  .openapi('ProfileProposalRequest')

/** A picture attached to a proposal request: what it is and its bytes in base64. */
const ProposalImageSchema = z
  .object({
    mimeType: z.enum(PROPOSAL_IMAGE_TYPES),
    data: z
      .string()
      .min(1)
      .max(PROPOSAL_IMAGE_MAX_LENGTH)
      .openapi({ description: 'The image bytes in base64.' })
  })
  .strict()
  .openapi('ProposalImage')

/** The streamed proposal's request: the plain one, and pictures for a model that reads them; unknown fields are refused. */
export const ProfileProposalStreamRequestSchema = z
  .object({
    ...ProfileProposalRequestSchema.shape,
    images: z.array(ProposalImageSchema).max(PROPOSAL_MAX_IMAGES).optional().openapi({
      description: 'Pictures the request refers to. The chosen model must read images.'
    })
  })
  .strict()
  .openapi('ProfileProposalStreamRequest')

/** The revised profile the model proposes; nothing is stored until the user saves it. */
export const ProfileProposalSchema = z
  .object({
    markdown: z.string(),
    summary: z.string().openapi({
      description: 'What changed, or the answer when nothing did, in the language of the request.'
    })
  })
  .openapi('ProfileProposal')

/** What this server's profile proposal can do, so a hub built for a newer server knows what to offer. */
export const ProposalCapabilitiesSchema = z
  .object({
    stream: z.literal(true).openapi({
      description: 'The proposal can be streamed: `POST .../profile/proposal/stream` reports its stages.'
    }),
    images: z.boolean().openapi({
      description: 'The chosen model reads images, so the streamed proposal accepts `images`.'
    }),
    imagesReason: z.string().optional().openapi({
      description: 'Why `images` is false, in words for the user; absent when it is true.'
    })
  })
  .openapi('ProposalCapabilities')

/** A new title for a document, or null to go back to the Word name; unknown fields are refused. */
export const RenameSchema = z
  .object({ title: z.string().trim().min(1).max(TITLE_MAX_LENGTH).nullable() })
  .strict()

/** The fast mode switch to store; unknown fields are refused. */
export const SaveFastModeSchema = z.object({ enabled: z.boolean() }).strict()

/** The developer switches to store, one or both; unknown fields are refused. */
export const SaveDeveloperSwitchesSchema = z
  .object({ metrics: z.boolean().optional(), experiments: z.boolean().optional() })
  .strict()

/** The standing correction instructions to store; unknown fields are refused. */
export const SavePreferencesSchema = z
  .object({ correctionInstructions: z.string().max(CORRECTION_INSTRUCTIONS_MAX_LENGTH).nullable() })
  .strict()
