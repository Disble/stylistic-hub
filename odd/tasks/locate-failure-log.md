# Locate-failure log

Objective: an opt-in hub log of suggestions the add-in could not locate in Word, fed by a new API v1 route.
Branch: `feature/locate-failure-log` (from `dev`). Delivery: `ask-on-risk`. Runner: `bun run test` (vitest).

## Specs

- S1. `POST /api/v1/diagnostics/locate-failures`, new scope `diagnostics`. Body, strict (unknown fields refused with `validation_failed`): `suggestionId` 16 lowercase hex; `documentId` uuid; `stage` `"context" | "anchor" | "unknown"`; `message` 1..500 chars; optional `observedText` ≤ 4000 chars; `addinVersion` 1..64 chars; `host` `{ platform, version }`, each 1..64 chars, strict. A valid body answers 202 with no body, whether the id is known or not and whether logging is on or off.
- S2. Each request becomes one self-contained JSON line: the time, the request body, `known`, and, when the hub stored that suggestion, the stored suggestion with every field plus `analysisId` and `chunkId`. An unknown id is still logged, with `"known": false`, never a 404 ("If the id is unknown, still log the line with a flag instead of answering 404").
- S3. Privacy, the user's decision verbatim: "Log text and save everything, but only if the use turn on an new option in settings". The option is a switch on the Server screen, off by default and persisted. While it is off the hub writes nothing.
- S4. The line goes to `addin-locate-failures.log` in the hub's logs folder, so "Export diagnostics" includes it. When the file reaches 5 MB it is renamed to `addin-locate-failures.1.log` (replacing the previous one) and a new file starts.
- S5. Docs: `docs/api.md` (scope table and route), `docs/addin-contract.md` scope example, and the roadmap's privacy line.

Not built: telemetry or upload of any kind, a general settings screen, a log viewer, a configurable cap.

## Tasks

- T1 [S1, S2] backend route + suggestion join, reported to the main process over `process.parentPort` — inline — done, abbf8e1 (RED 12 failing → GREEN, api-v1.test.ts, app.test.ts)
- T2 [S3, S4] main: opt-in setting, log writer with rotation, IPC + Server screen switch — inline — done, abbf8e1 (RED → GREEN, locate-failure-log.test.ts, ServerScreen.test.tsx)
- T3 [S5] docs — inline — done, abbf8e1

## Log

- L1 (2026-11-27, the add-in session `stylistic-addon-00`, on the user's behalf): request for a hub endpoint persisting "No encontrado" failures to the logs folder; contract proposed by them, owned by the hub.
- L2 (2026-11-27, user): "Log text and save everything, but only if the use turn on an new option in settings".
- L3 Design: the backend parses its flags strictly, so a new CLI flag would crash older servers. The backend therefore posts the line to the main process (`process.parentPort`). The main process owns the opt-in and the file, and a server or hub on the other side that is older or newer ignores the message. Rotation is a single rename at 5 MB (about 10 lines), not a dependency: one writer, one file pair.
- L4 Evidence: `vitest run` 761/761; `test:coverage` gate exit 0; lint and typecheck clean. `format:check` flags only untracked `.archify/`, `design/` and `.impeccable/` files that predate this work. The module-switch guard test caught the hub's own copy of the scope list (`MODULE_SCOPES`), and `diagnostics` was added there too. A new hub with an older server is fine: the older server drops an unknown scope with a log line and answers the route 404. The task pane fires and forgets.
- L5 (2026-11-29, user, about skipping the broken react-doctor step): "No, never no-verify". The step works again now that react-doctor's oxlint dependency is fixed upstream (oxlint 1.95.0). The gate then flagged two type exports with no consumers (`LocateFailureLine`, `LocateFailureLogOptions`), and both were made module-local. Every hook passed on commit abbf8e1.
- L6 Review: `gentle-ai review assess --base-ref ec168eb --committed-only`, which needs the unrelated untracked folders excluded, rated abbf8e1 medium / `under_budget`. No review is due, and the boundary stays pending at ec168eb. Next step: the user decides whether to merge to `dev`. Once the route is on `dev`, tell `stylistic-addon-00` so they can test end to end.
