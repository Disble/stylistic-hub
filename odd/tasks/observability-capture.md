# Observability capture

Objective: every real request to the model, every step that feeds the model, every suggestion and every
decision of the author leaves one row in a DuckDB file of the backend, written as the backend works. Step 1 of three in
`reports/Arquitectura de observabilidad del hub (propuesta).md`; this document covers only that step.
Branch `feature/observability-capture` (from `dev`), in the worktree
`stylistic-hub-worktrees/observability-capture`.
Delivery: ask-on-risk. Runner: `bun run test`, `bun run typecheck`, `bun run lint`.

## Specs

Terms: a "model request" is one request the Pi adapter sends to the provider; one `structuredCall` makes two
when the fast tier fails and the call is sent again (`src/backend/adapters/pi/pi-llm/pi-llm.ts:55`). A "local
step" is a workflow step that calls no model. A "row" is one record of the table of S3.

- S1 The user: "tokens por llamada y coste, yo sí lo he pedido". Each model request leaves one row when it
  settles, whatever workflow made it (analysis, profile update, feedback) and whether it succeeded or failed.
  A `structuredCall` that makes two requests leaves two rows. Values come from Pi's final message
  (`usage.input`, `usage.output`, `usage.cacheRead`, `usage.cacheWrite`, `usage.reasoning`,
  `usage.cost`, `provider`, `model`, `responseId`, `stopReason`, `errorMessage`), never from an estimate.
- S2 The user: "el output, en realidad debería ser el input y el output, pero como mínimo el output de los
  pasos que no utilizan modelos también deben registrarse. ¿Por qué? Nuevamente, ese output es justamente lo
  que recibe los modelos para poder trabajar." The local steps `load-profile`, `static-check` and `save` of
  the part workflow (`src/backend/analysis/analysis-workflow/analysis-workflow.ts`) each leave one row with
  their input and output as JSON text, each time their function really runs. A step that OpenWorkflow
  answers from its stored result leaves no row. The steps `start`, `finish` and `*-failed` leave none: they
  only keep state and give the model nothing (assumption, mine).
- S3 The user: "sí, porque eso también es parte de la data para postanalisis" (to storing what the model
  received and returned). One table `span`, columns:
  `id`, `analysis_id`, `chunk_id`, `part`, `document_key`, `step`, `kind` (`model` or `local`),
  `started_at`, `ended_at`, `first_token_at`, `provider`, `model`, `fast_tier` (boolean), `prompt_version`,
  `response_id`, `stop_reason`, `error`, `input_tokens`, `output_tokens`, `cache_read_tokens`,
  `cache_write_tokens`, `reasoning_tokens`, `cost`, `system`, `input`, `output`.
  For a model request `system` and `input` are the exact system text and prompt sent, and `output` the
  arguments the model submitted (or nothing when it failed). Columns that do not apply are null. The system
  text is stored in every row: storing it once saved 3 MB of 26 MB over 1,000 analyses (measured
  2026-12-18), so no separate table.
- S4 The context travels as an argument. `StructuredCallInput` gains an optional field with the analysis id,
  chunk id, part and document key; the analysis workflows fill it. A call without it (feedback) leaves a row
  with those columns null.
- S5 `first_token_at` is the time of the first event of the model's response (the adapter already follows
  them, `pi-llm.ts:43`). The user accepted storing it with "puede ser": tentative.
- S6 `prompt_version` is a short hash of the fixed text of the request: the system text, the answer schema
  and the prompt as built for an empty part with the same settings (the pieces `scripts/prompt-tokens.ts`
  already lists). Two requests share a version exactly when that fixed text is equal. How the caller hands
  the fixed prompt text to the adapter is to be settled while implementing (assumption, mine: one more
  optional field of the call).
- S7 The user: DuckDB "para que no sobrecargamos la que ya tenemos". Rows go to one DuckDB file,
  `observability.duckdb`, next to `stylistic.db`. Only the backend opens it. The file is opened, and the
  table created when missing, the first time there is a row to write, not at startup. Each row is written
  when its request or step ends; no queue and no timer.
- S8 Recording never changes an analysis. The domain reaches the file through a new port whose methods never
  reject, like `StaticChecker.check`. When the file cannot be opened or a write fails, the backend logs one
  line the first time and goes on without recording; workflows and model calls return what they return
  today. The recorder is an optional dependency of whoever records: tests leave it out and nothing is kept.
- S9 The server component ships DuckDB: `@duckdb/node-api` is a dependency, an external of the server bundle
  (`scripts/build-config/vite-server`) and unpacked from the asar for the built-in backend
  (`electron-builder.yml`, as `sherpa-onnx-node`). A hub run with `--server out/server` records one analysis.
- S11 The user, asked why the suggestions were copied later from SQLite: "y por qué no puede escribir el
  backend en sqlite y duckdb a la vez?" When a part is saved, each suggestion stored in SQLite also leaves
  one row in a table `suggestion` of the DuckDB file, with the same id: `id`, `analysis_id`, `chunk_id`,
  `part`, `position`, `category`, `severity`, `case` (`error`, `mejora`, `variante`, or null when the model
  declared none), `origin` (`model` or `static`) and `body` (the stored JSON). A save that OpenWorkflow
  replays leaves no second row, as in SQLite (`completePart`).
- S12 The case reaches DuckDB and nothing else changes: the body stored in SQLite and every API v1 answer are
  byte for byte what they are today (no `kind`). Today `normalizeSuggestion` deletes it right after the model
  answers (`src/backend/analysis/normalize/normalize.helpers.ts:14`).
- S13 When the author's decision on a suggestion is recorded, it also leaves one row in a table `decision`:
  `id`, `suggestion_id`, `action`, `has_comment`, `created_at`.
- S14 The first time the tables are created, the suggestions and decisions already in SQLite are loaded once,
  by id, with `case` null. Running it again adds nothing.
- S10 `docs/architecture.md` describes the port, the adapter and the file; `coverage-tiers.json` classifies
  the new modules. Each new module lives in its own folder.

Out of this step: the query routes, the screens, the MCP, the suggestions the hub could not place, limits on
DuckDB's memory or threads, schema migrations of the file (it can be deleted), batching, and the columns
genre and server version (nobody asked for them).

## Tasks

- [ ] T1 (S3, S7, S8, S9) Recorder port, do-nothing adapter and DuckDB adapter with its tests against a real
  file in a temporary folder; dependency, bundle external and asar unpack. Route: delegated (long session:
  the parent context is past the backstop). Risk: item 5
  (dependencies and delivery), so its own commit and an independent verifier.
- [ ] T2 (S1, S4, S5, S6) The Pi adapter records each model request. Route: inline.
- [ ] T3 (S2, S4) The part workflow records its local steps and passes the context to its calls; the profile
  workflow passes its context. Route: inline.
- [ ] T4 (S11, S12, S13) Suggestions and decisions go to DuckDB as they are saved, with the case. Route:
  inline. Risk: item 3 if the stored body or an API answer changes; S12's test pins that they do not.
- [ ] T5 (S14) One-time load of the history. Route: inline.
- [ ] T6 (S9, S10) Docs, coverage tiers, and one real analysis on a hub run with `--server out/server`,
  counting the rows it left. Route: inline.

Forecast: about 900 authored changed lines, over the 400 of one slice; the delivery strategy applies when
the user asks to publish.

## Log

- L1 2026-12-18. The user, asked "¿escribo ya la especificación del paso 1, la captura de cada llamada y
  cada paso en DuckDB?": "dale". Earlier requests this step answers are quoted in the specs and listed as
  P1 to P6 in the report.
- L2 2026-12-18. Measurements behind the specs (report, section "Medidas del 2026-12-18"): 36 analyses in two
  months; 26 MB per 1,000 analyses with input and output of every step; opening DuckDB adds about 28 MB to
  the process; a write per analysis took about 3 ms in the probe, which is why S7 has no batching.
- L3 2026-12-18. Cut before writing, for lack of a request, a failure or a measurement: in-memory batching
  with flush points, a separate table of prompt texts, memory and thread limits, genre and server version
  columns, rows for the bookkeeping steps.
- L4 2026-12-18. Not verified: that DuckDB loads from the built-in backend outside the asar; Windows arm64;
  that an older DuckDB fails cleanly on a newer file (S8 covers the failure either way).
- L5 2026-12-18. The user: "y por qué no puede escribir el backend en sqlite y duckdb a la vez?" and, to
  joining the former steps 1 and 2: "Sobre lo primero que dijiste, sí. Dale." Added S11 to S14 and T4, T5;
  the copy from SQLite stays only as the one-time load. Not specified, nobody asked: rows for the suggestions
  the hub could not place.
- L6 2026-12-18. The user, asked "¿Empiezo a implementar el paso 1?": "dale". Worktree and branch created from
  `dev` at e5c37e6. T1 started.
- L7 2026-12-18. T1 written by a delegated writer. Observed by the parent: adapter tests 5 of 5; 200 inserts
  at once on one connection all landed (parallel parts do this). Reported by the writer: typecheck and lint
  clean, `build:server` leaves `@duckdb/*` external and installed beside the bundle, whole suite 1842 passed.
  RED was an import failure (the adapter file moved aside), not an assertion failure. Not verified: loading
  the addon from the packaged app; that is T6's real run.
