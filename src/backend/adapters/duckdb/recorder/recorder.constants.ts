/** Creates the `span` table when the file has none (docs/architecture.md, "Observability file"). */
export const CREATE_SPAN_TABLE = `
CREATE TABLE IF NOT EXISTS span (
  id VARCHAR,
  analysis_id VARCHAR,
  chunk_id VARCHAR,
  part INTEGER,
  document_key VARCHAR,
  step VARCHAR,
  kind VARCHAR,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  first_token_at TIMESTAMPTZ,
  provider VARCHAR,
  model VARCHAR,
  fast_tier BOOLEAN,
  prompt_version VARCHAR,
  response_id VARCHAR,
  stop_reason VARCHAR,
  error VARCHAR,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cache_read_tokens INTEGER,
  cache_write_tokens INTEGER,
  reasoning_tokens INTEGER,
  cost DOUBLE,
  input_cost DOUBLE,
  output_cost DOUBLE,
  cache_read_cost DOUBLE,
  cache_write_cost DOUBLE,
  system VARCHAR,
  input VARCHAR,
  output VARCHAR
)`

/**
 * Creates the side table that keeps whether a model request went with pictures, keeping the `span` table exactly as older
 * servers write it; a span with no row here has unknown pictures (a local step, or one recorded before this existed).
 */
export const CREATE_SPAN_IMAGES_TABLE = `
CREATE TABLE IF NOT EXISTS span_images (
  span_id VARCHAR PRIMARY KEY,
  images BOOLEAN
)`

/** Creates the `suggestion` table when the file has none: what a part saved, under the hub database's ids. */
export const CREATE_SUGGESTION_TABLE = `
CREATE TABLE IF NOT EXISTS suggestion (
  id VARCHAR PRIMARY KEY,
  analysis_id VARCHAR,
  chunk_id VARCHAR,
  part INTEGER,
  position INTEGER,
  category VARCHAR,
  severity VARCHAR,
  "case" VARCHAR,
  origin VARCHAR,
  body VARCHAR
)`

/** Creates the `decision` table when the file has none: what the author did with a suggestion. */
export const CREATE_DECISION_TABLE = `
CREATE TABLE IF NOT EXISTS decision (
  id VARCHAR PRIMARY KEY,
  suggestion_id VARCHAR,
  action VARCHAR,
  has_comment BOOLEAN,
  created_at TIMESTAMPTZ
)`

/**
 * Creates the side table that keeps the final proposal and whether the suggestion was consulted, leaving
 * `decision` exactly as older servers write it; a decision with no row here had neither.
 */
export const CREATE_DECISION_PROPOSAL_TABLE = `
CREATE TABLE IF NOT EXISTS decision_proposal (
  decision_id VARCHAR PRIMARY KEY,
  text VARCHAR,
  origin VARCHAR,
  consulted BOOLEAN
)`

/** Whether the file already has its tables; `suggestion` stands for the three, made together. */
export const HAS_TABLES = "SELECT 1 FROM information_schema.tables WHERE table_name = 'suggestion'"

/** Writes one suggestion, unless its id is already there. */
export const INSERT_SUGGESTION =
  'INSERT OR IGNORE INTO suggestion VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)'

/** Writes one decision, unless its id is already there; its time is text in the parameters and an instant in the table. */
export const INSERT_DECISION =
  'INSERT OR IGNORE INTO decision (id, suggestion_id, action, has_comment, created_at) VALUES ($1, $2, $3, $4, CAST($5 AS TIMESTAMPTZ))'

/** Writes the final proposal and consulted flag of one decision, unless its decision id is already there. */
export const INSERT_DECISION_PROPOSAL = 'INSERT OR IGNORE INTO decision_proposal VALUES ($1, $2, $3, $4)'

/** Writes one span; the three times are text in the parameters and instants in the table. */
export const INSERT_SPAN = `
INSERT INTO span VALUES (
  $1, $2, $3, $4, $5, $6, $7,
  CAST($8 AS TIMESTAMPTZ), CAST($9 AS TIMESTAMPTZ), CAST($10 AS TIMESTAMPTZ),
  $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30
)`

/** Writes whether one span carried pictures, unless its span id is already there. */
export const INSERT_SPAN_IMAGES = 'INSERT OR IGNORE INTO span_images VALUES ($1, $2)'
