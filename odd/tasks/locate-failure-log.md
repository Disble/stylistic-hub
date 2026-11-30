# Apply-failure log (formerly locate-failure log)

Objective: an opt-in hub log of suggestions the add-in could not apply in Word, fed by a new API v1 route.
Branch: `feature/locate-failure-log`, merged into `dev` (b82c888); then `feature/apply-failure-log` (from `dev`, T4). Delivery: `ask-on-risk`. Runner: `bun run test` (vitest).

## Specs

- S1. `POST /api/v1/diagnostics/apply-failures` (renamed from `locate-failures` before release, L7), new scope `diagnostics`. Body, strict (unknown fields refused with `validation_failed`): `suggestionId` 16 lowercase hex; `documentId` uuid; `reason` `"not-found" | "covered-by-existing-cc" | "command-error"`, required; `stage` `"context" | "anchor" | "unknown"`; `message` 1..500 chars; optional `observedText` ≤ 4000 chars; optional `rebasedContext` ≤ 4000 chars; optional `observedTextUnavailable` `"anchor-not-found" | "read-failed"`, refused unless `stage` is `context` and `observedText` is absent; optional `appliedBefore`, ≤ 200 suggestion ids (16 lowercase hex), oldest first; `addinVersion` 1..64 chars; `host` `{ platform, version }`, each 1..64 chars, strict. A valid body answers 202 with no body, whether the id is known or not and whether logging is on or off.
- S2. Each request becomes one self-contained JSON line: the time, the request body, `known`, and, when the hub stored that suggestion, the stored suggestion with every field plus `analysisId` and `chunkId`. An unknown id is still logged, with `"known": false`, never a 404 ("If the id is unknown, still log the line with a flag instead of answering 404"). Each `appliedBefore` id is joined the same way, as `{ suggestionId, known, stored? }`.
- S3. Privacy, the user's decision verbatim: "Log text and save everything, but only if the use turn on an new option in settings". The option is a switch on the Server screen, off by default and persisted. While it is off the hub writes nothing.
- S4. The line goes to `addin-apply-failures.log` in the hub's logs folder, so "Export diagnostics" includes it. When the file reaches 5 MB it is renamed to `addin-apply-failures.1.log` (replacing the previous one) and a new file starts. The Server screen switch reads "Log suggestions Word could not apply".
- S5. Docs: `docs/api.md` (scope table and route), `docs/addin-contract.md` scope example, and the roadmap's privacy line.

Not built: telemetry or upload of any kind, a general settings screen, a log viewer, a configurable cap.

## Tasks

- T1 [S1, S2] backend route + suggestion join, reported to the main process over `process.parentPort` — inline — done, abbf8e1 (RED 12 failing → GREEN, api-v1.test.ts, app.test.ts)
- T2 [S3, S4] main: opt-in setting, log writer with rotation, IPC + Server screen switch — inline — done, abbf8e1 (RED → GREEN, locate-failure-log.test.ts, ServerScreen.test.tsx)
- T3 [S5] docs — inline — done, abbf8e1
- T4 [S1, S2, S4, S5] apply-failure contract (L7): rename, `reason`, `rebasedContext`, `observedTextUnavailable`, `appliedBefore` joined — inline — done, 479842a (RED 4 failing → GREEN, api-v1.test.ts)

## Log

- L1 (2026-11-27, the add-in session `stylistic-addon-00`, on the user's behalf): request for a hub endpoint persisting "No encontrado" failures to the logs folder; contract proposed by them, owned by the hub.
- L2 (2026-11-27, user): "Log text and save everything, but only if the use turn on an new option in settings".
- L3 Design: the backend parses its flags strictly, so a new CLI flag would crash older servers. The backend therefore posts the line to the main process (`process.parentPort`). The main process owns the opt-in and the file, and a server or hub on the other side that is older or newer ignores the message. Rotation is a single rename at 5 MB (about 10 lines), not a dependency: one writer, one file pair.
- L4 Evidence: `vitest run` 761/761; `test:coverage` gate exit 0; lint and typecheck clean. `format:check` flags only untracked `.archify/`, `design/` and `.impeccable/` files that predate this work. The module-switch guard test caught the hub's own copy of the scope list (`MODULE_SCOPES`), and `diagnostics` was added there too. A new hub with an older server is fine: the older server drops an unknown scope with a log line and answers the route 404. The task pane fires and forgets.
- L5 (2026-11-29, user, about skipping the broken react-doctor step): "No, never no-verify". The step works again now that react-doctor's oxlint dependency is fixed upstream (oxlint 1.95.0). The gate then flagged two type exports with no consumers (`LocateFailureLine`, `LocateFailureLogOptions`), and both were made module-local. Every hook passed on commit abbf8e1.
- L6 Review: `gentle-ai review assess --base-ref ec168eb --committed-only`, which needs the unrelated untracked folders excluded, rated abbf8e1 medium / `under_budget`. No review is due, and the boundary stays pending at ec168eb. Next step: the user decides whether to merge to `dev`. Once the route is on `dev`, tell `stylistic-addon-00` so they can test end to end.
- L7 (2026-11-29). Proposal from the add-in session `stylistic-addon-75`: add `reason`, `rebasedContext`, `observedTextUnavailable` and `appliedBefore`, and rename the route to `/diagnostics/apply-failures`. Their reason: the add-in rebases a pending suggestion's context after an earlier change in the same sentence (add-in commit a6b4154), and failures other than not-found would never reach the log. They later corrected `anchor-absent` to `anchor-not-found`: "the add-in only knows that its search did not locate the anchor in the body. That does not prove the text is absent". User, choosing among the hub's options: "Yes, with rename (Recommended)". That means the four fields, plus the route, log file and switch label renamed to apply-failures. Nothing was released, so the old settings key `locateFailureLog` gets no migration. Branch `feature/apply-failure-log` from `dev`.
- L8 Evidence for T4: 770/770 tests; lint, typecheck and format clean; every hook passed on 479842a. Review assess (base `dev`, untracked folders excluded): medium / `under_budget`, so no review is due. Correction to L5: the react-doctor failure was not upstream. The oxlint 1.81.0 tarball has `dist/index.js`, but bunx's temporary install (`%TEMP%\bunx-*-react-doctor@latest`) had lost it. Deleting that folder fixed the gate; bunx rebuilds it.
