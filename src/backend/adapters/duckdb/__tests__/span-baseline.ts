/**
 * The baseline of a `span` table from before the pictures fact, as the server of that release wrote it: frozen
 * literals, never derived from the production constants, so a change to the table fails these tests.
 */

/** The columns of the baseline `span` table, in their order: never one more. */
export const BASELINE_COLUMNS = [
  'id',
  'analysis_id',
  'chunk_id',
  'part',
  'document_key',
  'step',
  'kind',
  'started_at',
  'ended_at',
  'first_token_at',
  'provider',
  'model',
  'fast_tier',
  'prompt_version',
  'response_id',
  'stop_reason',
  'error',
  'input_tokens',
  'output_tokens',
  'cache_read_tokens',
  'cache_write_tokens',
  'reasoning_tokens',
  'cost',
  'input_cost',
  'output_cost',
  'cache_read_cost',
  'cache_write_cost',
  'system',
  'input',
  'output'
]

/** The DuckDB type of each baseline column, in the same order. */
const BASELINE_TYPES = [
  'VARCHAR',
  'VARCHAR',
  'VARCHAR',
  'INTEGER',
  'VARCHAR',
  'VARCHAR',
  'VARCHAR',
  'TIMESTAMPTZ',
  'TIMESTAMPTZ',
  'TIMESTAMPTZ',
  'VARCHAR',
  'VARCHAR',
  'BOOLEAN',
  'VARCHAR',
  'VARCHAR',
  'VARCHAR',
  'VARCHAR',
  'INTEGER',
  'INTEGER',
  'INTEGER',
  'INTEGER',
  'INTEGER',
  'DOUBLE',
  'DOUBLE',
  'DOUBLE',
  'DOUBLE',
  'DOUBLE',
  'VARCHAR',
  'VARCHAR',
  'VARCHAR'
]

/** The baseline `CREATE TABLE span` of a server from before the pictures fact: its 30 typed columns. */
export const BASELINE_SPAN_TABLE = `CREATE TABLE span (${BASELINE_COLUMNS.map(
  (column, index) => `${column} ${BASELINE_TYPES[index]}`
).join(', ')})`

/** The baseline `INSERT_SPAN` of a server from before the pictures fact: 30 positional values. */
export const BASELINE_INSERT_SPAN = `
INSERT INTO span VALUES (
  $1, $2, $3, $4, $5, $6, $7,
  CAST($8 AS TIMESTAMPTZ), CAST($9 AS TIMESTAMPTZ), CAST($10 AS TIMESTAMPTZ),
  $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30
)`

/** The baseline 30 parameters, in the column order of the baseline table. */
export const BASELINE_PARAMETERS = [
  'old-span',
  'a2',
  '0',
  0,
  'doc',
  'profile-chat',
  'model',
  '2026-12-18T11:00:00.000Z',
  '2026-12-18T11:00:05.000Z',
  null,
  'anthropic',
  'claude-x',
  false,
  'v1',
  'r1',
  'toolUse',
  null,
  100,
  20,
  0,
  0,
  null,
  0.5,
  0.2,
  0.3,
  0,
  0,
  'system',
  'prompt',
  '{}'
]
