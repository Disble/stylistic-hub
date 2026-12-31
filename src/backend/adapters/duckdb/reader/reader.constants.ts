import type {
  AuthorFigures,
  BreakdownFigures,
  ObservabilityTotals,
  RequestSums
} from '../../../ports/observability-reader'
import { PIPELINE_STEP } from '../../../pipeline/pipeline-catalog'

/** The step whose model request a suggestion belongs to: the request that wrote it. */
export const CORRECTION_STEP = PIPELINE_STEP.correction

/** The step that records the text of each part before the model sees it. */
const STATIC_CHECK_STEP = PIPELINE_STEP.staticCheck

/** How every instant leaves the file: ISO 8601 text in UTC with milliseconds, from a TIMESTAMPTZ column. */
const ISO = "'%Y-%m-%dT%H:%M:%S.%gZ'"

/** What one model request used: input plus output plus cache-read plus cache-write tokens. */
const TOKENS = `(coalesce(sp.input_tokens, 0) + coalesce(sp.output_tokens, 0)
  + coalesce(sp.cache_read_tokens, 0) + coalesce(sp.cache_write_tokens, 0))`

/** How long a request or step took, in milliseconds. */
const DURATION = 'CAST(epoch_ms(sp.ended_at) - epoch_ms(sp.started_at) AS DOUBLE)'

/**
 * The tables seen as the queries need them (CTEs, without `WITH`): `latest` is the author's last decision on
 * each suggestion; `corrected` the one model request of a part that wrote its suggestions (the latest, if a
 * step ran twice); `sug` each suggestion with that request's step, model, prompt version, document and end
 * time, which is when it was suggested. A suggestion kept from before the record has no request: those
 * columns are null.
 */
const VIEWS = `
latest AS (
  SELECT d.suggestion_id, arg_max_null(struct_pack(
    action := d.action,
    proposal_text := p.text,
    proposal_origin := p.origin
  ), d.created_at) AS d
  FROM decision d LEFT JOIN decision_proposal p ON p.decision_id = d.id
  GROUP BY d.suggestion_id
),
corrected AS (
  SELECT analysis_id, chunk_id, part,
    arg_max(id, ended_at) AS span_id, any_value(step) AS step, arg_max(model, ended_at) AS model,
    arg_max(prompt_version, ended_at) AS prompt_version, arg_max(document_key, ended_at) AS document_key,
    max(ended_at) AS ended_at
  FROM span WHERE kind = 'model' AND step = $correctionStep GROUP BY analysis_id, chunk_id, part
),
sug AS (
  SELECT s.id, s.analysis_id, s.chunk_id, s.part, s.position, s.category, s.severity, s."case" AS "case",
    s.origin, s.body, c.span_id, c.step, c.model, c.prompt_version, c.document_key,
    c.ended_at AS suggested_at, (l.d).action AS decision,
    (l.d).proposal_text AS proposal_text, (l.d).proposal_origin AS proposal_origin
  FROM suggestion s
  LEFT JOIN corrected c ON c.analysis_id = s.analysis_id AND c.chunk_id = s.chunk_id AND c.part = s.part
  LEFT JOIN latest l ON l.suggestion_id = s.id
)`

/**
 * The newest analysis of each document: the one whose first step started last. An analysis with no document is
 * its own newest. Whatever the period, so a document's newest run is the same run for any period.
 */
const NEWEST_ANALYSES = `(
  SELECT arg_max(analysis_id, started_at) FROM (
    SELECT analysis_id, coalesce(max(document_key), analysis_id) AS document_key, min(started_at) AS started_at
    FROM span WHERE analysis_id IS NOT NULL GROUP BY analysis_id
  ) GROUP BY document_key
)`

/** What a suggestion `ALIAS` must be to match the case, category and severity filters, each left out being no bound. */
const KIND_FILTER = `
  AND (CAST($caseName AS VARCHAR) IS NULL OR ALIAS."case" = $caseName)
  AND (CAST($category AS VARCHAR) IS NULL OR ALIAS.category = $category)
  AND (CAST($severity AS VARCHAR) IS NULL OR ALIAS.severity = $severity)`

/** The filters of the common query parameters on a span `sp`. With a case, category or severity, only the requests that wrote a suggestion matching all of them: the latest correction request of a part owns its suggestions. */
const SPAN_FILTER = `
  AND (CAST($from AS TIMESTAMPTZ) IS NULL OR sp.started_at >= CAST($from AS TIMESTAMPTZ))
  AND (CAST($to AS TIMESTAMPTZ) IS NULL OR sp.started_at < CAST($to AS TIMESTAMPTZ))
  AND (CAST($step AS VARCHAR) IS NULL OR sp.step = $step)
  AND (CAST($model AS VARCHAR) IS NULL OR sp.model = $model)
  AND (CAST($documentKey AS VARCHAR) IS NULL OR sp.document_key = $documentKey)
  AND (CAST($promptVersion AS VARCHAR) IS NULL OR sp.prompt_version = $promptVersion)
  AND (CAST($analysis AS VARCHAR) IS NULL OR sp.analysis_id IN ${NEWEST_ANALYSES})
  AND ((CAST($caseName AS VARCHAR) IS NULL AND CAST($category AS VARCHAR) IS NULL AND CAST($severity AS VARCHAR) IS NULL)
    OR (sp.step = $correctionStep AND EXISTS (
    SELECT 1 FROM suggestion s WHERE s.analysis_id = sp.analysis_id AND s.chunk_id = sp.chunk_id
      AND s.part = sp.part ${KIND_FILTER.replaceAll('ALIAS', 's')}) AND NOT EXISTS (
    SELECT 1 FROM span later WHERE later.kind = 'model' AND later.step = $correctionStep
      AND later.analysis_id = sp.analysis_id AND later.chunk_id = sp.chunk_id AND later.part = sp.part
      AND later.ended_at > sp.ended_at)))`

/** The filters of the common query parameters on a suggestion `g` of `sug`. */
const SUGGESTION_FILTER = `
  AND (CAST($from AS TIMESTAMPTZ) IS NULL OR g.suggested_at >= CAST($from AS TIMESTAMPTZ))
  AND (CAST($to AS TIMESTAMPTZ) IS NULL OR g.suggested_at < CAST($to AS TIMESTAMPTZ))
  AND (CAST($step AS VARCHAR) IS NULL OR g.step = $step)
  AND (CAST($model AS VARCHAR) IS NULL OR g.model = $model)
  AND (CAST($documentKey AS VARCHAR) IS NULL OR g.document_key = $documentKey)
  AND (CAST($promptVersion AS VARCHAR) IS NULL OR g.prompt_version = $promptVersion)
  AND (CAST($analysis AS VARCHAR) IS NULL OR g.analysis_id IN ${NEWEST_ANALYSES})
  ${KIND_FILTER.replaceAll('ALIAS', 'g')}`

/** The columns of a request and of a suggestion a breakdown groups by; a request has no case. */
export const DIMENSION_COLUMNS = {
  step: { span: 'sp.step', suggestion: 'g.step' },
  model: { span: 'sp.model', suggestion: 'g.model' },
  document: { span: 'sp.document_key', suggestion: 'g.document_key' },
  promptVersion: { span: 'sp.prompt_version', suggestion: 'g.prompt_version' },
  case: { span: null, suggestion: 'g."case"' },
  category: { span: null, suggestion: 'g.category' },
  severity: { span: null, suggestion: 'g.severity' }
} as const

/** What the model requests of the filters used. */
export const TOTALS_REQUESTS = `
SELECT CAST(count(*) AS INTEGER) AS requests,
  CAST(coalesce(sum(sp.input_tokens), 0) AS DOUBLE) AS inputTokens,
  CAST(coalesce(sum(sp.output_tokens), 0) AS DOUBLE) AS outputTokens,
  CAST(coalesce(sum(sp.cache_read_tokens), 0) AS DOUBLE) AS cacheReadTokens,
  CAST(coalesce(sum(sp.cache_write_tokens), 0) AS DOUBLE) AS cacheWriteTokens,
  CAST(coalesce(sum(sp.reasoning_tokens), 0) AS DOUBLE) AS reasoningTokens,
  CAST(coalesce(sum(sp.cost), 0) AS DOUBLE) AS cost
FROM span sp WHERE sp.kind = 'model' ${SPAN_FILTER}`

/** The suggestions of the filters, and what the author decided on them. */
export const TOTALS_SUGGESTIONS = `
WITH ${VIEWS}
SELECT CAST(count(*) AS INTEGER) AS suggestions,
  CAST(count(*) FILTER (WHERE g.decision = 'accept') AS INTEGER) AS accepted,
  CAST(count(*) FILTER (WHERE g.decision = 'reject') AS INTEGER) AS rejected
FROM sug g WHERE true ${SUGGESTION_FILTER}`

/** How many analyses the filters leave: those with a step or a suggestion that matches, as the analyses list has. */
export const TOTALS_ANALYSES = `
WITH ${VIEWS}
SELECT CAST(count(DISTINCT id) AS INTEGER) AS analyses FROM (
  SELECT sp.analysis_id AS id FROM span sp WHERE sp.analysis_id IS NOT NULL ${SPAN_FILTER}
  UNION ALL
  SELECT g.analysis_id AS id FROM sug g WHERE true ${SUGGESTION_FILTER}
)`

/**
 * Tokens and cost per day with a model request. A day is the computer's own: the backend runs on the author's
 * computer, and DuckDB reads its time zone, so work done late in the evening stays in that evening's day.
 */
export const SERIES = `
SELECT strftime(sp.started_at, '%Y-%m-%d') AS day,
  CAST(coalesce(sum(sp.input_tokens), 0) AS DOUBLE) AS inputTokens,
  CAST(coalesce(sum(sp.cache_read_tokens), 0) AS DOUBLE) AS cacheReadTokens,
  CAST(coalesce(sum(sp.output_tokens), 0) AS DOUBLE) AS outputTokens,
  CAST(coalesce(sum(sp.cost), 0) AS DOUBLE) AS cost,
  CAST(coalesce(sum(sp.input_cost), 0) AS DOUBLE) AS inputCost,
  CAST(coalesce(sum(sp.cache_read_cost), 0) AS DOUBLE) AS cacheReadCost,
  CAST(coalesce(sum(sp.output_cost), 0) AS DOUBLE) AS outputCost
FROM span sp WHERE sp.kind = 'model' ${SPAN_FILTER}
GROUP BY day ORDER BY day`

/** One request, as a row of a breakdown; `KEY` is the column it is grouped by. */
export const BREAKDOWN_REQUEST = `
SELECT KEY AS dimension, 1 AS requests, ${TOKENS} AS tokens, CAST(coalesce(sp.cost, 0) AS DOUBLE) AS cost,
  0 AS suggestions, 0 AS accepted, 0 AS rejected
FROM span sp WHERE sp.kind = 'model' ${SPAN_FILTER}`

/** One suggestion, as a row of a breakdown; `KEY` is the column it is grouped by. */
export const BREAKDOWN_SUGGESTION = `
SELECT KEY AS dimension, 0 AS requests, 0 AS tokens, CAST(0 AS DOUBLE) AS cost,
  1 AS suggestions, CASE WHEN g.decision = 'accept' THEN 1 ELSE 0 END AS accepted,
  CASE WHEN g.decision = 'reject' THEN 1 ELSE 0 END AS rejected
FROM sug g WHERE true ${SUGGESTION_FILTER}`

/**
 * When the first and the last request of each value of a dimension started, whatever the period, and the
 * step most of them ran in; `KEY` is the column.
 */
export const FIRST_SEEN = `
SELECT KEY AS dimension, strftime(min(sp.started_at) AT TIME ZONE 'UTC', ${ISO}) AS firstSeen,
  strftime(max(sp.started_at) AT TIME ZONE 'UTC', ${ISO}) AS lastSeen, mode(sp.step) AS step
FROM span sp WHERE sp.kind = 'model' GROUP BY dimension`

/** Adds the rows of a breakdown up per value of the dimension; `ROWS` stands for the rows to add. */
export const BREAKDOWN_SUM = `
WITH ${VIEWS}
SELECT dimension, CAST(sum(requests) AS INTEGER) AS requests, CAST(sum(tokens) AS DOUBLE) AS tokens,
  CAST(sum(cost) AS DOUBLE) AS cost, CAST(sum(suggestions) AS INTEGER) AS suggestions,
  CAST(sum(accepted) AS INTEGER) AS accepted, CAST(sum(rejected) AS INTEGER) AS rejected
FROM (ROWS) GROUP BY dimension ORDER BY tokens DESC, dimension`

/**
 * The analyses the filters leave, each with the figures of the steps and of the suggestions that match. An
 * analysis with suggestions and no steps (kept from before the record) has zero figures and no start.
 */
export const ANALYSES = `
WITH ${VIEWS},
steps AS (
  SELECT sp.analysis_id, min(sp.started_at) AS started_at, max(sp.ended_at) AS ended_at,
    max(sp.document_key) AS document_key, count(DISTINCT sp.chunk_id || ':' || sp.part) AS parts,
    count(*) FILTER (WHERE sp.kind = 'model') AS requests,
    sum(CASE WHEN sp.kind = 'model' THEN ${TOKENS} ELSE 0 END) AS tokens,
    sum(CASE WHEN sp.kind = 'model' THEN coalesce(sp.cost, 0) ELSE 0 END) AS cost
  FROM span sp WHERE sp.analysis_id IS NOT NULL ${SPAN_FILTER}
  GROUP BY sp.analysis_id
),
saved AS (
  SELECT g.analysis_id, count(*) AS suggestions, max(g.document_key) AS document_key,
    count(*) FILTER (WHERE g.decision = 'accept') AS accepted, count(*) FILTER (WHERE g.decision = 'reject') AS rejected
  FROM sug g WHERE true ${SUGGESTION_FILTER}
  GROUP BY g.analysis_id
)
SELECT coalesce(a.analysis_id, b.analysis_id) AS analysisId, strftime(a.started_at AT TIME ZONE 'UTC', ${ISO}) AS startedAt,
  coalesce(a.document_key, b.document_key) AS documentKey,
  CAST(coalesce(a.parts, 0) AS INTEGER) AS parts, CAST(coalesce(a.requests, 0) AS INTEGER) AS requests,
  CAST(coalesce(a.tokens, 0) AS DOUBLE) AS tokens, CAST(coalesce(a.cost, 0) AS DOUBLE) AS cost,
  CAST(coalesce(b.suggestions, 0) AS INTEGER) AS suggestions,
  CAST(coalesce(b.accepted, 0) AS INTEGER) AS accepted, CAST(coalesce(b.rejected, 0) AS INTEGER) AS rejected,
  CAST(coalesce(epoch_ms(a.ended_at) - epoch_ms(a.started_at), 0) AS DOUBLE) AS durationMs
FROM steps a FULL JOIN saved b ON a.analysis_id = b.analysis_id
WHERE CAST($search AS VARCHAR) IS NULL OR coalesce(a.analysis_id, b.analysis_id) IN (
  SELECT analysis_id FROM span
  WHERE contains(lower(input), lower($search)) OR contains(lower(output), lower($search)))`

/** How the analyses list is ordered: the newest first, the ones with no steps last. */
export const ANALYSES_ORDER = 'startedAt DESC NULLS LAST, analysisId'

/** The model requests the filters leave, with the suggestions each wrote and the author rejected. */
export const REQUESTS = `
WITH ${VIEWS},
made AS (
  SELECT span_id, count(*) AS suggestions, count(*) FILTER (WHERE decision = 'reject') AS rejected
  FROM sug GROUP BY span_id
)
SELECT sp.id AS id, sp.analysis_id AS analysisId, strftime(sp.started_at AT TIME ZONE 'UTC', ${ISO}) AS startedAt,
  sp.document_key AS documentKey, sp.step AS step, sp.part AS part, sp.model AS model,
  sp.prompt_version AS promptVersion, left(sp.input, 200) AS preview, ${DURATION} AS durationMs, CAST(${TOKENS} AS DOUBLE) AS tokens,
  CAST(coalesce(sp.cost, 0) AS DOUBLE) AS cost, CAST(coalesce(m.suggestions, 0) AS INTEGER) AS suggestions,
  CAST(coalesce(m.rejected, 0) AS INTEGER) AS rejected
FROM span sp LEFT JOIN made m ON m.span_id = sp.id
WHERE sp.kind = 'model' ${SPAN_FILTER}
  AND (CAST($minDurationMs AS INTEGER) IS NULL OR ${DURATION} >= $minDurationMs)
  AND (CAST($minRejected AS INTEGER) IS NULL OR coalesce(m.rejected, 0) >= $minRejected)
  AND (CAST($search AS VARCHAR) IS NULL
    OR contains(lower(sp.input), lower($search)) OR contains(lower(sp.output), lower($search)))`

/** The sums over the requests the filters leave; wraps the requests query. */
export const REQUESTS_SUMS = `
SELECT CAST(coalesce(sum(cost), 0) AS DOUBLE) AS cost, CAST(coalesce(sum(tokens), 0) AS DOUBLE) AS tokens,
  CAST(coalesce(sum(suggestions), 0) AS INTEGER) AS suggestions, CAST(coalesce(sum(rejected), 0) AS INTEGER) AS rejected
FROM (QUERY)`

/** How the requests list is ordered, by its `sort`; both put the largest first. */
export const REQUESTS_ORDER = {
  started: 'startedAt DESC, id',
  duration: 'durationMs DESC, id'
} as const

/** The suggestions the filters leave, with the author's latest decision on each. */
export const SUGGESTIONS = `
WITH ${VIEWS}
SELECT g.id AS id, g.analysis_id AS analysisId, strftime(g.suggested_at AT TIME ZONE 'UTC', ${ISO}) AS suggestedAt, g."case" AS "case",
  g.origin AS origin, g.category AS category, g.severity AS severity, g.body AS body,
  g.proposal_text AS proposalText, g.decision AS decision, g.document_key AS documentKey,
  g.step AS step, g.part AS part, g.span_id AS spanId
FROM sug g WHERE true ${SUGGESTION_FILTER}
  AND (CAST($decision AS VARCHAR) IS NULL
    OR (CAST($decision AS VARCHAR) = 'none' AND g.decision IS NULL) OR g.decision = $decision)
  AND (CAST($search AS VARCHAR) IS NULL
    OR contains(lower(g.body), lower($search))
    OR (g.proposal_text IS NOT NULL AND contains(lower(g.proposal_text), lower($search))))`

/** Where the matching suggestions come from; wraps the suggestions query. */
export const SUGGESTIONS_SOURCES = `
SELECT CAST(count(DISTINCT spanId) AS INTEGER) AS requests, CAST(count(DISTINCT analysisId) AS INTEGER) AS analyses
FROM (QUERY)`

/** How the suggestions list is ordered: the newest first, those with no time last. */
export const SUGGESTIONS_ORDER = 'suggestedAt DESC NULLS LAST, id'

/** The token the queries of steps leave for the expression that reads whether a step carried pictures. */
export const PICTURES = 'PICTURES'

/** What reads whether a step carried pictures from the side table, for a file that has it. */
export const PICTURES_KEPT = '(SELECT si.images FROM span_images si WHERE si.span_id = sp.id)'

/** What answers unknown pictures for a file recorded before the side table existed. */
export const PICTURES_UNKNOWN = 'CAST(NULL AS BOOLEAN)'

/**
 * Whether the file has the side table the recorder keeps whether a request carried pictures in; a file recorded before it
 * has none, and its steps answer null there.
 */
export const PICTURES_TABLE = `SELECT 1 FROM information_schema.tables WHERE table_name = 'span_images'`

/** The columns of a step, every one the `span` table keeps; `PICTURES` stands for the expression that reads whether it carried pictures. */
const SPAN_COLUMNS = `sp.id AS id, sp.analysis_id AS analysisId, sp.chunk_id AS chunkId, sp.part AS part,
  sp.document_key AS documentKey, sp.step AS step, sp.kind AS kind,
  strftime(sp.started_at AT TIME ZONE 'UTC', ${ISO}) AS startedAt, strftime(sp.ended_at AT TIME ZONE 'UTC', ${ISO}) AS endedAt,
  strftime(sp.first_token_at AT TIME ZONE 'UTC', ${ISO}) AS firstTokenAt, sp.provider AS provider, sp.model AS model,
  sp.fast_tier AS fastTier, sp.prompt_version AS promptVersion, sp.response_id AS responseId,
  sp.stop_reason AS stopReason, sp.error AS error, sp.input_tokens AS inputTokens,
  sp.output_tokens AS outputTokens, sp.cache_read_tokens AS cacheReadTokens,
  sp.cache_write_tokens AS cacheWriteTokens, sp.reasoning_tokens AS reasoningTokens, sp.cost AS cost, sp.input_cost AS inputCost, sp.output_cost AS outputCost,
  sp.cache_read_cost AS cacheReadCost, sp.cache_write_cost AS cacheWriteCost, sp.system AS system, sp.input AS input, sp.output AS output,
  PICTURES AS images`

/** Every step of one analysis, with every column, in time order. */
export const ANALYSIS_SPANS = `SELECT ${SPAN_COLUMNS}
FROM span sp WHERE sp.analysis_id = $analysisId ORDER BY sp.started_at, sp.id`

/** The step with the id given, of any analysis or of none (a feedback or profile conversation belongs to none). */
export const SPAN_BY_ID = `SELECT ${SPAN_COLUMNS}
FROM span sp WHERE sp.id = $spanId`

/** Every suggestion of one analysis, with the step that wrote it and the author's latest decision. */
export const ANALYSIS_SUGGESTIONS = `
WITH ${VIEWS}
SELECT g.id AS id, g.span_id AS spanId, g.chunk_id AS chunkId, g.part AS part, g.position AS position,
  g.category AS category, g.severity AS severity, g."case" AS "case", g.origin AS origin, g.body AS body,
  g.proposal_text AS proposalText, g.decision AS decision
FROM sug g WHERE g.analysis_id = $analysisId ORDER BY g.chunk_id, g.part, g.position, g.id`

/** The suggestions of the filters per week (the computer's, starting on Monday) of when they were made. */
export const AUTHOR_WEEKS = `
WITH ${VIEWS}
SELECT strftime(date_trunc('week', g.suggested_at), '%Y-%m-%d') AS week,
  CAST(count(*) FILTER (WHERE g.decision = 'accept') AS INTEGER) AS accepted,
  CAST(count(*) FILTER (WHERE g.decision = 'reject') AS INTEGER) AS rejected,
  CAST(count(*) FILTER (WHERE g.decision IS NULL) AS INTEGER) AS notReviewed
FROM sug g WHERE g.suggested_at IS NOT NULL ${SUGGESTION_FILTER}
GROUP BY week ORDER BY week`

/** The suggestions of the filters per category, the most first. */
export const AUTHOR_CATEGORIES = `
WITH ${VIEWS}
SELECT g.category AS category, CAST(count(*) AS INTEGER) AS suggestions,
  CAST(count(*) FILTER (WHERE g.decision = 'accept') AS INTEGER) AS accepted,
  CAST(count(*) FILTER (WHERE g.decision = 'reject') AS INTEGER) AS rejected,
  CAST(count(*) FILTER (WHERE g.decision IS NULL) AS INTEGER) AS notReviewed
FROM sug g WHERE true ${SUGGESTION_FILTER}
GROUP BY g.category ORDER BY suggestions DESC, g.category`

/**
 * The analyses with a static-check step the filters leave, and some words in it: when the first one started, the words of the text
 * of all its parts (the step's input is `{"text": ...}`), and every suggestion the analysis has.
 */
export const AUTHOR_ANALYSES = `
WITH ${VIEWS},
checked AS (
  SELECT sp.analysis_id, min(sp.started_at) AS started_at,
    sum(len(regexp_extract_all(coalesce(CAST(sp.input AS JSON) ->> 'text', ''), '\\S+'))) AS words
  FROM span sp WHERE sp.step = '${STATIC_CHECK_STEP}' AND sp.analysis_id IS NOT NULL ${SPAN_FILTER}
  GROUP BY sp.analysis_id HAVING words > 0
),
made AS (SELECT analysis_id, count(*) AS suggestions FROM sug GROUP BY analysis_id)
SELECT c.analysis_id AS analysisId, strftime(c.started_at AT TIME ZONE 'UTC', ${ISO}) AS startedAt,
  CAST(c.words AS INTEGER) AS words, CAST(coalesce(m.suggestions, 0) AS INTEGER) AS suggestions
FROM checked c LEFT JOIN made m ON m.analysis_id = c.analysis_id
ORDER BY c.started_at, c.analysis_id`

/** What a read answers when the file does not exist yet. */
export const NO_TOTALS: ObservabilityTotals = {
  requests: 0,
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  reasoningTokens: 0,
  cost: 0,
  suggestions: 0,
  accepted: 0,
  rejected: 0,
  analyses: 0
}

/** The figures of a value the period before had no request or suggestion for. */
export const NO_FIGURES: BreakdownFigures = {
  requests: 0,
  tokens: 0,
  cost: 0,
  suggestions: 0,
  accepted: 0,
  rejected: 0
}

/** What the author charts show of a record with nothing in it. */
export const NO_AUTHOR_FIGURES: AuthorFigures = {
  weeks: [],
  analyses: [],
  categories: [],
  headline: { acceptedShare: null, suggestionsPerThousandWords: null },
  previous: null
}

/** The sums over no requests. */
export const NO_REQUEST_SUMS: RequestSums = { cost: 0, tokens: 0, suggestions: 0, rejected: 0 }
