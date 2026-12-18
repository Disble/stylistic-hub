# Observability query

Objective: what the capture step records in `observability.duckdb` can be read: by the author in three hub
screens, and by an agent through an MCP. Step 2 of three in
`reports/Arquitectura de observabilidad del hub (propuesta).md`; it builds on `odd/tasks/observability-capture.md`.
Branch: to be created from `feature/observability-capture` when implementation is authorized.
Delivery: ask-on-risk. Runner: `bun run test`, `bun run typecheck`, `bun run lint`; screens also pass the
`ui-review` skill against the approved canvas.

## Specs

Terms: "the file" is `observability.duckdb`. "The canvas" is the approved design, "Hub: pantalla de métricas"
(https://claude.ai/artifact/1TFNV5voTPWbbS2UDueXfh), which the user approved with "lo veo bien" after the cut
agreed on 2026-12-18. A "period" is a start and an end instant.

### Reading the file

- S1 Only the backend opens the file (capture S7). Reads go through a new port, separate from `Recorder`,
  whose DuckDB adapter uses the same open file as the recorder: DuckDB lets one process hold the file, so a
  second instance in the backend would fail. A read when the file does not exist yet answers empty results
  and does not create it.
- S2 The user: "análisis multidimensional". Three aggregate operations over a period, each with the same
  optional filters (step, model, document, prompt version, case):
  - total: requests, input, output, cache-read, cache-write and reasoning tokens, and cost;
  - breakdown by one dimension (step, model, document, prompt version or case): the same totals per value,
    and the totals of the period just before, of the same length, for the change the canvas shows;
  - series: tokens and cost per day.
  Breaking down by case counts suggestions and their decisions, since a model request has no case.
- S3 Three lists with filters, newest first, paged: analyses, model requests and suggestions, with the
  columns and filter fields each has in the canvas's Explore screen. Search matches the text of `input` and
  `output` (requests) or `body` (suggestions), case-insensitively.
- S4 The detail of one analysis: its spans in time order, each with its data, `system`, `input` and
  `output`; and its suggestions, each with its case, origin and the author's decision when there is one.

### API

- S5 New routes under `/api/v1/observability/`, defined like the existing ones (`createRoute` and zod
  schemas in `src/backend/adapters/http/api-v1/`, so `/openapi.json` carries them): `GET .../totals`,
  `GET .../breakdown`, `GET .../series`, `GET .../analyses`, `GET .../requests`, `GET .../suggestions`,
  `GET .../analyses/{analysisId}`. Every one needs the bearer token, as every route does (`docs/api.md`).
  An invalid query is `400 validation_failed`; an unknown analysis is `404`.
- S6 A new scope `observability` covers those routes and nothing else (`module-tokens.constants.ts`), so a
  token limited to it can read the record and cannot start analyses or change anything.
- S7 `docs/api.md` describes the routes and the scope.

### Screens

- S8 The user: "para usuarios, definitivamente necesitamos un mini dashboard en el hub, así como se tiene el
  de workflows". Three screens, built with Fluent UI v9 and matching the canvas at the same size:
  - Metrics: tokens and cost per day, and the breakdown by step, model, document, prompt version and case,
    with the change against the previous period and sorting by column. Periods: 7 days, 30 days, All, Custom.
  - Explore: one list seen as Analyses, Model calls or Suggestions, each with its table and filters, search
    in the content, and a preview of the text.
  - Analysis detail: its steps in time and, for each, its data, input, output and the suggestions it
    produced with the author's decision. Reasoning and cache-write tokens, the fast-tier field, and time to
    first token and speed appear here only.
- S9 The screens get their data as the Workflow screen does: `window.hub` in the renderer, IPC to the main
  process, and `hubCall` to the API with the hub token, which the renderer never sees
  (`src/main/hub-api/hub-call.ts`). They wait for the server like the other backend screens
  (`useServerLoad`, `BACKEND_SCREENS`).
- S10 The chart. The hub has no chart library. Assumption, mine, to confirm while implementing: adopt
  `@fluentui/react-charts` (the chart package of the design system already in use) rather than drawing it by
  hand, per "do not reinvent the wheel"; if it does not fit the canvas, say so before writing a custom one.
- S11 UI text is English, as the rest of the hub's screens.

### Agents

- S12 The user: "la otra opción es el MCP. Ahí puedes poner token de autenticación. dejarlo protegido por
  gitignore." An MCP server exposes the operations of S2 to S4 as tools, read-only, over the same routes.
  The agent keeps the address and the token in its own configuration file, which stays out of git.
- S13 Proposed, pending the user's word: the agent's token reaches only the `observability` scope (S6) and is
  derived like a module's (`moduleToken`: an HMAC keyed by the hub token), so nothing new is stored or
  rotated. The hub writes it to a file `agent-token` beside `hub-token`, with the same restricted mode. The
  agent's configuration names that file and holds no secret.
- S14 Proposed, pending the user's word: the backend serves the MCP itself over HTTPS (streamable HTTP) at
  the API's address; the token travels in the `Authorization` header. Evidence in L4.

Out of this step (see "Fuera del plan" in the report): latency percentiles, failure chart, brush on the
histogram, click on the bars, configurable columns, saved views, custom dashboards, alerts, comments with
review status, JSON download from the screen, a CLI, prompt evaluation (step 3).

## Open decisions

- The user's confirmation of S13 and S14.
- Clients other than Claude Code: not tested (L4).

## Tasks

- [ ] T1 (S1-S4) Read port and its DuckDB adapter over the recorder's open file, tested against a real file.
  Route: inline.
- [ ] T2 (S5-S7) The routes, the scope and `docs/api.md`. Route: inline. Risk to assess: item 2 (a new scope
  in the token check).
- [ ] T3 (S9) The bridge: preload, IPC and main-process calls for the seven routes. Route: inline.
- [ ] T4 (S8, S10, S11) Metrics screen and its navigation entry.
- [ ] T5 (S8, S11) Explore screen.
- [ ] T6 (S8, S11) Analysis detail.
- [x] T7 (S14) The certificate probe, done before the rest because the user asked for evidence instead of
  assumptions (L4).
- [ ] T8 (S12-S14) The MCP server in the backend, the agent's token file and the configuration example in
  the docs, after the user confirms S13 and S14.

T4 to T6 are independent screens with disjoint folders once T3 exists; they may run as parallel writers.

Forecast: no measured basis yet. A rough guess is 2,500 to 3,500 authored changed lines, far over one slice
of 400; the delivery strategy applies when the user asks to publish.

## Log

- L1 2026-12-18. The user, asked "¿Empiezo el paso 2 (rutas de consulta, pantallas y MCP) escribiendo primero
  su especificación?": "ok". This document is that specification; implementation is not authorized yet.
- L2 2026-12-18. Map of the code this step touches (read-only explorer): routes in
  `src/backend/adapters/http/api-v1/` with `GET /modules` as the pattern; scopes in
  `module-tokens.constants.ts`, taken from the first path segment; the Workflow screen reads through
  `window.hub` → IPC → `hubCall`; no MCP dependency, no chart library, no reader of the file; the only Fluent
  table is in `src/renderer/provider/model-breakdown/`.
- L3 2026-12-18. Cut before writing, for lack of a request: a button in the hub to copy the agent's
  configuration (it would answer S13, but nobody asked for it: left as an open decision), a refresh timer on
  the screens, export, and caching of query results (aggregates took 3 to 11 ms in the probe of 2026-12-18).
- L4 2026-12-18. The user, to a recommendation that rested on an untested transport: "para eso tienes que
  probar, no ganas nada declarando supocisiones". Probed against the user's running hub (TLS only, no token)
  and a local echo server:
  - Claude Code 2.1.353 (native install, Windows) pointed at `https://localhost:41730` as an HTTP MCP server
    completed TLS with no extra setting and got the hub's HTTP answers: it trusts the Windows store, where
    the hub's CA already is. Its docs say the same (`CLAUDE_CODE_CERT_STORE` defaults to `bundled,system`).
  - It sent `Authorization: Bearer ...` both from `"headers"` with `${VAR}` and from `"headersHelper"`, a
    command whose JSON output it uses as headers; the helper read the token from a file.
  - Node 24 `fetch` fails by default (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`) and works with `--use-system-ca`,
    with `NODE_EXTRA_CA_CERTS`, with `ca`, or with the leaf pinned.
  - Bun 1.4.5 fails by default and also with `NODE_EXTRA_CA_CERTS` (`UNSUPPORTED_CONSTRAINT_TYPE`: the CA's
    name constraints, as Electron).
  - Windows `curl.exe` fails on the revocation check (`CRYPT_E_NO_REVOCATION_CHECK`).
  Not tested: Codex, OpenCode, Pi or any other MCP client; Claude Code installed through npm.
