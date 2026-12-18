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
  system VARCHAR,
  input VARCHAR,
  output VARCHAR
)`

/** Creates the `suggestion` table when the file has none: what a part saved, under the hub database's ids. */
export const CREATE_SUGGESTION_TABLE = `
CREATE TABLE IF NOT EXISTS suggestion (
  id VARCHAR,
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
  id VARCHAR,
  suggestion_id VARCHAR,
  action VARCHAR,
  has_comment BOOLEAN,
  created_at TIMESTAMPTZ
)`

/** Writes one suggestion. */
export const INSERT_SUGGESTION = 'INSERT INTO suggestion VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)'

/** Writes one decision; its time is text in the parameters and an instant in the table. */
export const INSERT_DECISION = 'INSERT INTO decision VALUES ($1, $2, $3, $4, CAST($5 AS TIMESTAMPTZ))'

/** Writes one span; the three times are text in the parameters and instants in the table. */
export const INSERT_SPAN = `
INSERT INTO span VALUES (
  $1, $2, $3, $4, $5, $6, $7,
  CAST($8 AS TIMESTAMPTZ), CAST($9 AS TIMESTAMPTZ), CAST($10 AS TIMESTAMPTZ),
  $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26
)`
