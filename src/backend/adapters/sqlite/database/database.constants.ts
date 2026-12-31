import type { Migration } from './database.types'

/**
 * Schema migrations, applied in order; the array index plus one is the `user_version` it leaves.
 * Append only: never edit a migration that has shipped.
 */
export const MIGRATIONS: readonly Migration[] = [
  {
    kind: 'contract',
    sql: `CREATE TABLE document (
    document_key TEXT PRIMARY KEY,
    title TEXT,
    genre TEXT NOT NULL
      CHECK (genre IN ('narrativa-literaria', 'ensayo-academico', 'periodismo-cultural', 'general')),
    processing_config TEXT NOT NULL
      CHECK (json_valid(processing_config) AND json_type(processing_config) = 'object'),
    profile_markdown TEXT NOT NULL
  ) STRICT`
  },
  {
    kind: 'contract',
    sql: `CREATE TABLE preferences (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    correction_instructions TEXT CHECK (length(correction_instructions) <= 4000)
  ) STRICT`
  },
  // API v1: the analyses the add-in starts, their chunks and suggestions, and the feedback on them.
  {
    kind: 'contract',
    sql: `ALTER TABLE document ADD COLUMN profile_updated_at TEXT;
  CREATE TABLE analysis (
    id TEXT PRIMARY KEY,
    document_key TEXT NOT NULL REFERENCES document (document_key),
    status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'partial', 'failed', 'canceled')),
    profile_status TEXT NOT NULL CHECK (profile_status IN ('pending', 'updated', 'unchanged', 'failed')),
    run_id TEXT,
    created_at TEXT NOT NULL,
    finished_at TEXT
  ) STRICT;
  CREATE TABLE analysis_chunk (
    analysis_id TEXT NOT NULL REFERENCES analysis (id),
    chunk_id TEXT NOT NULL,
    position INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed', 'canceled')),
    parts_total INTEGER NOT NULL CHECK (parts_total > 0),
    parts_done INTEGER NOT NULL DEFAULT 0,
    dropped INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    PRIMARY KEY (analysis_id, chunk_id)
  ) STRICT;
  CREATE TABLE suggestion (
    id TEXT PRIMARY KEY,
    analysis_id TEXT NOT NULL,
    chunk_id TEXT NOT NULL,
    part INTEGER NOT NULL,
    position INTEGER NOT NULL,
    body TEXT NOT NULL CHECK (json_valid(body)),
    FOREIGN KEY (analysis_id, chunk_id) REFERENCES analysis_chunk (analysis_id, chunk_id)
  ) STRICT;
  CREATE INDEX suggestion_by_chunk ON suggestion (analysis_id, chunk_id, part, position);
  CREATE TABLE feedback (
    id TEXT PRIMARY KEY,
    suggestion_id TEXT NOT NULL REFERENCES suggestion (id),
    action TEXT NOT NULL CHECK (action IN ('accept', 'reject')),
    comment TEXT,
    status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
    outcome TEXT CHECK (outcome IN ('updated', 'ignored', 'acknowledged')),
    summary TEXT,
    error TEXT,
    created_at TEXT NOT NULL
  ) STRICT`
  },
  // The parts already recorded, so a part whose save OpenWorkflow replays is recorded once. Expand: a new
  // table that schema-3 servers never read, so they can still open the database (minReaderSchema stays 3).
  {
    kind: 'expand',
    sql: `CREATE TABLE analysis_part (
    analysis_id TEXT NOT NULL,
    chunk_id TEXT NOT NULL,
    part INTEGER NOT NULL,
    PRIMARY KEY (analysis_id, chunk_id, part),
    FOREIGN KEY (analysis_id, chunk_id) REFERENCES analysis_chunk (analysis_id, chunk_id)
  ) STRICT`
  },
  // The title the user gives a document in the hub, kept apart from the Word name the add-in sends so a
  // later analysis does not overwrite it. Expand: a new nullable column that schema-4 servers never read.
  {
    kind: 'expand',
    sql: 'ALTER TABLE document ADD COLUMN custom_title TEXT'
  },
  // The fast-mode switch: whether model calls ask the provider for its faster tier. Off by default, also for the
  // row that already exists: the user turns it on. Expand: a new column with a default that schema-5 servers never
  // read, and whose inserts (id and instructions only) still succeed.
  {
    kind: 'expand',
    sql: 'ALTER TABLE preferences ADD COLUMN fast_mode INTEGER NOT NULL DEFAULT 0 CHECK (fast_mode IN (0, 1))'
  },
  // The settings of the pipeline's steps (odd/tasks/workflow-canvas.md P4): one row per step and option, the value
  // as JSON. No CHECK on step names, so a new step or option needs no migration; rows of a removed step are ignored.
  // Expand: a new table that schema-6 servers never read, so they can still open the database (minReaderSchema stays 3).
  {
    kind: 'expand',
    sql: `CREATE TABLE step_settings (
    step TEXT NOT NULL,
    option TEXT NOT NULL,
    value TEXT NOT NULL,
    PRIMARY KEY (step, option)
  ) STRICT`
  },
  // Experiments and their tests (odd/tasks/experiments.md S10): a test keeps its definition, its estimate and its
  // result as JSON, so it can be run later and repeated. Expand: new tables that schema-7 servers never read, so they
  // can still open the database (minReaderSchema stays 3).
  {
    kind: 'expand',
    sql: `CREATE TABLE experiment (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('open', 'closed')),
    suggestion_id TEXT,
    analysis_id TEXT,
    chunk_id TEXT,
    part INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;
  CREATE TABLE experiment_test (
    id TEXT PRIMARY KEY,
    experiment_id TEXT NOT NULL REFERENCES experiment (id),
    analysis_id TEXT NOT NULL,
    parts TEXT NOT NULL CHECK (json_valid(parts)),
    edits TEXT NOT NULL CHECK (json_valid(edits)),
    watched_suggestion_id TEXT,
    state TEXT NOT NULL CHECK (state IN ('planned', 'running', 'done', 'failed')),
    estimate TEXT NOT NULL CHECK (json_valid(estimate)),
    result TEXT CHECK (result IS NULL OR json_valid(result)),
    error TEXT,
    created_at TEXT NOT NULL,
    finished_at TEXT
  ) STRICT;
  CREATE INDEX experiment_test_by_experiment ON experiment_test (experiment_id, created_at)`
  },
  // The developer switches of the Settings screen (odd/tasks/experiments.md S6): the Metrics screen, and the datasets and
  // experiments with their MCP tools. Off by default, also for the row that already exists. Expand: new columns with a
  // default that schema-8 servers never read, and whose inserts (id and another column only) still succeed.
  {
    kind: 'expand',
    sql: `ALTER TABLE preferences ADD COLUMN developer_metrics INTEGER NOT NULL DEFAULT 0 CHECK (developer_metrics IN (0, 1));
  ALTER TABLE preferences ADD COLUMN developer_experiments INTEGER NOT NULL DEFAULT 0 CHECK (developer_experiments IN (0, 1))`
  },
  // The cards of an experiment's canvas (odd/tasks/experiments.md S9, S10): a kind, a place and size, and the data the
  // kind draws, as JSON; `choice` is what the user picked on a "Choose one" card. Expand: a new table that schema-9
  // servers never read, so they can still open the database (minReaderSchema stays 3).
  {
    kind: 'expand',
    sql: `CREATE TABLE canvas_card (
    id TEXT PRIMARY KEY,
    experiment_id TEXT NOT NULL REFERENCES experiment (id),
    kind TEXT NOT NULL,
    x REAL NOT NULL,
    y REAL NOT NULL,
    w REAL NOT NULL,
    h REAL NOT NULL,
    data TEXT NOT NULL CHECK (json_valid(data)),
    choice TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;
  CREATE INDEX canvas_card_by_experiment ON canvas_card (experiment_id, created_at)`
  },
  // What the user wrote on a card for the agent (odd/tasks/experiments.md T8): one comment per card, any kind. Expand: a
  // nullable column that schema-10 servers never read, so they can still open the database.
  {
    kind: 'expand',
    sql: `ALTER TABLE canvas_card ADD COLUMN comment TEXT`
  },
  // What the agent asks with an experiment and what it expects of a test (odd/tasks/experiments.md S14): null when it gave
  // neither, as every row stored before. Expand: nullable columns that schema-11 servers never read, and whose inserts
  // (which name their columns) still succeed.
  {
    kind: 'expand',
    sql: `ALTER TABLE experiment ADD COLUMN question TEXT;
  ALTER TABLE experiment_test ADD COLUMN expects TEXT`
  },
  // The recorded model step a test sends again (odd/tasks/experiments.md S15): null for a test of parts, as every row
  // stored before. Expand: a nullable column that schema-12 servers never read, and whose inserts (which name their
  // columns) still succeed.
  {
    kind: 'expand',
    sql: 'ALTER TABLE experiment_test ADD COLUMN span_id TEXT'
  },
  // The questions asked about a suggestion (odd/tasks/editorial-conversation.md S1, S4): the card and excerpt the first
  // one pins, and the answered turns in order, as JSON. One row per conversation, so a turn is one atomic statement.
  // Expand: a new table that schema-13 servers never read, so they can still open the database (minReaderSchema stays 3).
  {
    kind: 'expand',
    sql: `CREATE TABLE inquiry (
    id TEXT PRIMARY KEY,
    context TEXT NOT NULL CHECK (json_valid(context)),
    turns TEXT NOT NULL CHECK (json_valid(turns) AND json_type(turns) = 'array')
  ) STRICT`
  },
  // The final proposal the author decided on (odd/tasks/suggestion-update.md S5): its text and origin, null when the
  // decision was on the initial suggestion. Expand: nullable columns that schema-14 servers never read, and whose
  // inserts (which name their columns) still succeed.
  {
    kind: 'expand',
    sql: `ALTER TABLE feedback ADD COLUMN proposal_text TEXT;
  ALTER TABLE feedback ADD COLUMN proposal_origin TEXT CHECK (proposal_origin IN ('alternative', 'author'))`
  },
  // Whether the author asked the investigator about the suggestion before deciding (S5, stored for metrics): null when
  // unknown. Expand: a nullable column that schema-15 servers never read, and whose named-column inserts still succeed.
  {
    kind: 'expand',
    sql: 'ALTER TABLE feedback ADD COLUMN consulted INTEGER CHECK (consulted IN (0, 1))'
  }
]

/** The schema this server writes: the number of migrations. */
export const SCHEMA_VERSION = MIGRATIONS.length
