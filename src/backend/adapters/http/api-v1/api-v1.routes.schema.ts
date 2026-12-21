import { createRoute, z } from '@hono/zod-openapi'
import { conflictResponse, problemResponse } from '../problem'
import { refused, security, STREAM_DESCRIPTION } from './api-v1.constants'
import { documentBodyRoute, json, resourceRoute, settingRoutes } from './api-v1.helpers'
import {
  AgentConnectionSchema,
  AnalysisRequestSchema,
  AnalysisSchema,
  ApplyFailureSchema,
  DocumentIdSchema,
  DocumentListSchema,
  DeveloperSwitchesSchema,
  DocumentSchema,
  FastModeSchema,
  FeedbackRequestSchema,
  FeedbackSchema,
  ModulesSchema,
  PreferencesSchema,
  ProfileProposalRequestSchema,
  ProfileProposalStreamRequestSchema,
  ProfileProposalSchema,
  ProposalCapabilitiesSchema,
  RunningAnalysesSchema,
  RunningQuerySchema,
  ProfileSaveSchema,
  RenameSchema,
  SaveDeveloperSwitchesSchema,
  SaveFastModeSchema,
  SavePreferencesSchema,
  StatusSchema
} from './api-v1.schema'

/** The standing correction instructions. */
const preferences = settingRoutes('/preferences', PreferencesSchema, SavePreferencesSchema, {
  read: 'The standing correction instructions',
  save: 'Save the standing correction instructions; null or blank clears them',
  answer: 'The preferences'
})

/** Fast mode, off by default. */
const fastMode = settingRoutes('/preferences/fast-mode', FastModeSchema, SaveFastModeSchema, {
  read: 'Whether model calls ask the provider for its faster tier, and whether the chosen model has one',
  save: 'Turn fast mode on or off; off by default',
  answer: 'The fast mode switch'
})

/** The developer switches, in no module scope: only the hub flips them. */
const developerSwitches = settingRoutes(
  '/developer/switches',
  DeveloperSwitchesSchema,
  SaveDeveloperSwitchesSchema,
  {
    read: 'The developer switches of the Settings screen; both off by default',
    save: 'Turn the Metrics screen, or datasets and experiments, on or off; the switch left out stays as it was',
    answer: 'The developer switches'
  }
)

/** The routes of API v1, the contract the add-in's `HubAnalysisAdapter` is written against. */
export const routes = {
  status: createRoute({
    method: 'get',
    path: '/status',
    security,
    summary: 'Whether the hub can analyze now',
    responses: { 200: json(StatusSchema, 'The hub’s version and readiness'), 401: refused[401] }
  }),
  modules: createRoute({
    method: 'get',
    path: '/modules',
    security,
    summary: 'The modules the hub serves at /m/{id}/ and their versions',
    responses: { 200: json(ModulesSchema, 'The served modules'), 401: refused[401] }
  }),
  documents: createRoute({
    method: 'get',
    path: '/documents',
    security,
    summary: 'Every document the hub has seen, the most recently changed profile first',
    responses: { 200: json(DocumentListSchema, 'The documents'), 401: refused[401] }
  }),
  saveProfile: documentBodyRoute({
    method: 'put',
    path: '/documents/{documentId}/profile',
    summary: 'Save a style profile edited by the user, unless it changed since it was loaded',
    body: ProfileSaveSchema,
    status: 200,
    answer: DocumentSchema,
    description: 'The document as saved',
    errors: {
      404: problemResponse('No such document'),
      409: conflictResponse('The profile changed since it was loaded')
    }
  }),
  proposeProfile: documentBodyRoute({
    method: 'post',
    path: '/documents/{documentId}/profile/proposal',
    summary: 'Ask the model to revise the profile open in the editor; nothing is stored',
    body: ProfileProposalRequestSchema,
    status: 200,
    answer: ProfileProposalSchema,
    description: 'The revised profile and a summary',
    errors: {
      404: problemResponse('No such document'),
      409: problemResponse('No AI model is chosen in the hub')
    }
  }),
  proposalCapabilities: createRoute({
    method: 'get',
    path: '/profile/proposal/capabilities',
    security,
    summary: 'What the profile proposal of this server can do',
    responses: { 200: json(ProposalCapabilitiesSchema, 'The capabilities'), 401: refused[401] }
  }),
  streamProposal: createRoute({
    method: 'post',
    path: '/documents/{documentId}/profile/proposal/stream',
    security,
    summary:
      'Like the proposal, but reports each stage as it happens, as server-sent events; nothing is stored',
    description: STREAM_DESCRIPTION,
    request: {
      params: z.object({ documentId: DocumentIdSchema }),
      body: {
        required: true,
        content: { 'application/json': { schema: ProfileProposalStreamRequestSchema } }
      }
    },
    responses: {
      200: {
        description: 'A `text/event-stream` that ends with a `result` or a `problem` event',
        content: { 'text/event-stream': { schema: z.string() } }
      },
      ...refused,
      404: problemResponse('No such document'),
      409: problemResponse('No AI model is chosen in the hub'),
      413: problemResponse('The request is too large')
    }
  }),
  renameDocument: documentBodyRoute({
    method: 'put',
    path: '/documents/{documentId}/title',
    summary: 'Set the title the hub shows over the Word name; null goes back to the Word name',
    body: RenameSchema,
    status: 200,
    answer: DocumentSchema,
    description: 'The document',
    errors: { 404: problemResponse('No such document') }
  }),
  document: createRoute({
    method: 'get',
    path: '/documents/{documentId}',
    security,
    summary: 'A document’s genre and style profile',
    request: { params: z.object({ documentId: DocumentIdSchema }) },
    responses: {
      200: json(DocumentSchema, 'The document'),
      ...refused,
      404: problemResponse('No analysis of it yet')
    }
  }),
  startAnalysis: documentBodyRoute({
    method: 'post',
    path: '/documents/{documentId}/analyses',
    summary: 'Analyze a document, chunk by chunk',
    body: AnalysisRequestSchema,
    status: 202,
    answer: AnalysisSchema,
    description: 'The analysis, started',
    errors: { 409: problemResponse('No AI model is chosen in the hub') }
  }),
  runningAnalyses: createRoute({
    method: 'get',
    path: '/analyses',
    security,
    summary: 'The analyses that are running, most recent first, for the hub; belongs to no module scope',
    request: { query: RunningQuerySchema },
    responses: { 200: json(RunningAnalysesSchema, 'The running analyses'), ...refused }
  }),
  analysis: resourceRoute({
    method: 'get',
    path: '/analyses/{analysisId}',
    param: 'analysisId',
    summary: 'An analysis and its chunks so far',
    schema: AnalysisSchema,
    description: 'The analysis',
    missing: 'No such analysis'
  }),
  cancelAnalysis: resourceRoute({
    method: 'post',
    path: '/analyses/{analysisId}/cancel',
    param: 'analysisId',
    summary: 'Cancel an analysis and every chunk still running',
    schema: AnalysisSchema,
    description: 'The analysis, canceled, or as it finished',
    missing: 'No such analysis'
  }),
  submitFeedback: createRoute({
    method: 'post',
    path: '/feedback',
    security,
    summary: 'Accept or reject a suggestion; the hub learns from it in the background',
    request: { body: { required: true, content: { 'application/json': { schema: FeedbackRequestSchema } } } },
    responses: {
      202: json(FeedbackSchema, 'The feedback, recorded'),
      ...refused,
      404: problemResponse('The hub never made that suggestion')
    }
  }),
  feedback: resourceRoute({
    method: 'get',
    path: '/feedback/{feedbackId}',
    param: 'feedbackId',
    summary: 'What became of a piece of feedback',
    schema: FeedbackSchema,
    description: 'The feedback',
    missing: 'No such feedback'
  }),
  preferences: preferences.read,
  savePreferences: preferences.save,
  fastMode: fastMode.read,
  saveFastMode: fastMode.save,
  developerSwitches: developerSwitches.read,
  saveDeveloperSwitches: developerSwitches.save,
  agentConnection: createRoute({
    method: 'get',
    path: '/observability/agent',
    security,
    summary: 'When an agent last called the MCP endpoint since the backend started',
    responses: { 200: json(AgentConnectionSchema, 'The latest request'), 401: refused[401] }
  }),
  reportApplyFailure: createRoute({
    method: 'post',
    path: '/diagnostics/apply-failures',
    security,
    summary: 'Report a suggestion the task pane could not apply in Word; logged only if the user opted in',
    request: { body: { required: true, content: { 'application/json': { schema: ApplyFailureSchema } } } },
    responses: {
      202: {
        description: 'Accepted, whether the hub knows the suggestion or not and whether it logs it or not'
      },
      ...refused
    }
  })
}
