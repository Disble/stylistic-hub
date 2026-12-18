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

/** Writes one span; the three times are text in the parameters and instants in the table. */
export const INSERT_SPAN = `
INSERT INTO span VALUES (
  $1, $2, $3, $4, $5, $6, $7,
  CAST($8 AS TIMESTAMPTZ), CAST($9 AS TIMESTAMPTZ), CAST($10 AS TIMESTAMPTZ),
  $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26
)`
