# Experiments

Objective: replay a recorded analysis with a change and compare the result with what the author accepted and rejected, driven by an external agent over MCP, with a canvas in the hub. Step 3 of the observability plan.
Branch: `feature/experiments`, in its own worktree, based on `origin/dev` (observability is merged there; see Log L6). Delivery strategy: `ask-on-risk`. Forecast: about 4,500 authored lines, so several pull requests.
Test runner: `bun run test` (vitest); gate `bun run check`. Mockups: https://claude.ai/artifact/Qd6aLAYAkq1PsBRPG5Eu3b (21 artboards, approved as "suficiente por ahorita").

## Specs

S1. Replay. «la evaluación debe poder ser la reproducción de ese workflow guardado con los cambios. No desde Word ni desde el add-in». «El perfil es parte del workflow guardado, así que se reutiliza». Everything the flow read from outside on the analysis day (text, profile, static findings, correction instructions) comes from the record. A replay writes nothing to the hub's operational database and never touches the author's real analysis.

S2. Scope is flexible. «no hay solo un tipo de evaluación. ¿O acaso una librería de testing solo tiene un tipo de test?» A replay takes one part, several parts or the whole analysis, and a change that is either a prompt text given as data or the code the hub is running.

S3. Comparison. Counts, never an average: accepted lost, rejected repeated, same replacement, total and new suggestions, tokens and cost, plus the watched point (the failing suggestion: repeated or not). Shown beside the measured no-change loss (same prompt, 3 runs: 9, 10, 9 lost of 53 accepted). Numbers come from hub code, never from the model.

S4. Cost. «2 lanzamientos por prueba aceptable, 6 no». Nothing is launched without stating its cost and a confirmation given in the hub. No automatic retry.

S5. Agent over MCP. «La gente vive fuera conectado por MCP definitivamente. No vamos a usar la ruta de pi dentro del hub». «no te limites a Claude Code». The hub has no chat.

S6. Developer switches. «tener un settings y dentro del settings dos switches que simplemente digan activar métricas, activar datasets y el otro». «La nueva sección de settings debería llamarse desarrollador o modo desarrollo». Off by default; the screens below appear only when on.

S7. Connection indicator. «un pequeño indicador en el hub que demuestre que el MCP está conectado efectivamente».

S8. An experiment has three steps: the problem (fixed screens), tests (canvas), results (fixed screens). «que la sesión simplemente sea un tramo dentro del proceso». «¿cuál es la parte del workflow que estamos reemplazando? Esas partes que estaban demasiado rígidas». The section is named Experiments («no me gusta nada el nombre nuevo de la sección improvements»).

S9. Canvas. The agent places cards on the experiment's canvas in the hub: prebuilt cards it asks for by name, and views it builds itself, in one frame. «El punto es que las dos puedan funcionar dentro de la misma interfaz de forma limpia. Nada de transiciones raras». A card can be a test, a comparison, requirements, a choice among options or a reinterpretation of data.

S10. Saved and resumable. «tal vez una prueba no se pueda completar en una sola sesión, tal vez toque regresar en otro momento». «Una prueba está atada a una sesión. Sea lo que sea que contenga». An experiment, its canvas and its tests are stored; a test can be repeated from its saved definition.

S11. Finish. «dónde está mi pantalla de finalización. De decir, estos son los resultados finales de todas las pruebas que hemos hecho». A final report per experiment that leads into the result screens of each test.

S12. UI matches the approved mockups, checked side by side at the same size before showing.

## Tasks

Order: T1 to T3 give a usable test from the agent with no new screen; the UI follows.

- [x] T1 · S1, S2 · inline · Replay core: run the part workflow outside the durable engine with recorded inputs through its existing dependencies (`documents`, `staticChecks`, `correctionInstructions`, `analyses`, `recorder`), an in-memory `analyses`, an optional prompt text override per pass, and results written to a separate record file. Record the correction instructions as a local span so they can be replayed (see L4). · commits c1fb64b, 0b3f6a7
- [x] T2 · S3 · inline · Comparison: pure function over recorded and replayed suggestions and decisions; counts, watched point, no-change reference. · commits c1fb64b, 0b3f6a7
- [x] T3 · S4, S5, S10 · inline · Risk: item 2 (new write scope on the agent token) · Experiment store (experiments, tests with definition, canvas index and cards, in SQLite) and MCP tools: open, list and read an experiment; plan a replay (returns cost, waits for confirmation); run; compare; repeat. · commits c1fb64b, 0b3f6a7
- [x] T4 · S6, S7, S12 · delegated · Risk: item 2 (the switch gates the agent's write tools) · Settings screen with the Developer section and two switches; rail entries gated by them; indicator from the time of the agent's last request. · commits 5de7aff, 4d6ea15, 667e1cc
- [x] T5 · S8, S12 · delegated · Risk: none · commits fe144fd, 6b1e570 (reviewed, approved) · Datasets: recorded analyses, one analysis with its suggestions and decisions, suggestion detail. Reuse the Metrics `analysis-view` and `record-page`.
- [x] T6 · S4, S8, S10, S12 · delegated · Risk: item 2 (who may start a test and spend) · commits b35e9b7 (verifier: no blocker; reviewed, approved), 9ac2328, b6a40c7 (medium, under budget, not reviewed) · Experiments list and experiment page with its three steps; plan confirmation in the hub.
- [x] T7 · S9, S10, S12 · delegated · Risk: none · commits eea4cc0, 00ad884, 1ef8a5b (medium, under budget, not reviewed) · Canvas: pan and zoom surface, card frame, MCP tools to place, change and remove cards with a version check, prebuilt cards Requirements, Replay plan, Progress, Result, Text before and now, Choose one, Conclusion.
- [x] T8 · S9, S12 · delegated · commits 27eeb29, f5a7a51, 56d5f64 (verifier: no blocker; assessed high, review consent pending) · Risk: item 2 (agent-written HTML shown in the hub) · Cards built by the agent, in a sandboxed frame with the shared style.
- [x] T9 · S8, S11, S12 · delegated · Risk: none · commits 817ffd5, 87917c0, 0d9478a (medium, under budget, not reviewed) · Final report and the result screens (one part, text, step detail, whole analysis).

Deferred, with no task: comments on a card sent to the agent (no standard way for the hub to reach the agent; the agent would read them on request); prebuilt cards Step detail, Whole analysis and Two tests compared (the agent can build them until they repeat); labels for sizes other than 18 accepted; detecting a model-step change outside the prompt text.

## Log

L1. User, 2026-12-19: «Ya está. Creo que es suficiente por ahorita. Me parece que extender más esto ya no nos va a ser más productivo. Asumamos que hemos superado el 20% de la ley de Pareto. Bajo esa premisa, empieza a planificar el ODD para iniciar el desarrollo.»

L2. Design source: `reports/Evaluación de prompts del hub (propuesta).md` (version 6, judged APPROVED) for replay, comparison and isolation; the mockup canvas for screens. Where they differ, the mockups and the specs above win: the report still describes fixed screens for the middle step.

L3. Map of `feature/observability-query` (103 commits above `dev`, all its tasks done, owned by another session). It provides: DuckDB record with `span`, `suggestion`, `decision`; local spans for `load-profile`, `static-check` and `save` with input and output; a read-only MCP server at `/api/v1/observability/mcp` with a scoped bearer token; the Metrics screen; `analysis-workflow-harness.ts`, which already runs the workflow body with an inline step. It lacks: any write tool, any test marker, a Settings screen, a notion of a connected client, and a canvas with pan and zoom (`pipeline-canvas` only fits to size).

L4. Decisions from the map, mine:
- Test results go to a separate record file with the same schema, so no existing table changes and no consumer has to exclude tests.
- No change to the flow's code for replay: recorded inputs enter through the dependencies it already takes.
- The correction instructions are not stored on their own (only merged into the prompt), so a replay cannot feed them back today. T1 adds a local span for them; analyses recorded before that replay with the instructions read from the recorded prompt, or not at all (to verify in T1).
- `prompt_version` leaves out the profile and instructions; the comparison does not rely on it.
- The indicator shows the agent's last request, since the server keeps no sessions.

L6. Correction, 2026-12-19: L3 called the observability branch unmerged. Wrong: it went to `dev` as PR #138 (merge fe8e857, 22:36 UTC) and shipped in hub 1.15.0-beta.1 and server 1.8.0-beta.1. I had compared against the local `dev` of the shared checkout, which was 106 commits behind `origin/dev`. The map in L3 still holds: the merged code is the same commit that was read (d06a3fd).

L7. T1 and T2, 2026-12-20, inline (no writer reason). Decisions, mine:
- No new local step for the instructions: the `save` span's input gains `instructions` (null for none, absent when OpenWorkflow answered the correction from its store) and the `load-profile` span's input gains `genre`. A new step would have added a row to the released Metrics timeline that nobody asked for.
- A part recorded before this keeps neither: the replay uses today's genre and instructions and names them in `fromCurrent`.
- The prompt change given as data is a list of text edits (`old` to `new`) per pass, applied to its system text, prompt and fixed prompt; an edit that matches nothing rejects the call.
- Labels for any number of accepted from 15 on, in proportion to the measured 5 of 18 (it was deferred; a label only for exactly 18 would never show). Provisional, as the report says.
- Evidence: `replay.integration.test.ts` (5), `comparison.test.ts` (5), recording tests updated; RED seen on the recording change (`load-profile` input). The full gate stops at `format:check` on untracked local folders (`.archify`, `.impeccable`, `design`) that are not part of this change; lint, typecheck and the coverage gate were run on their own.

L8. T3 interim, mine: until the plan confirmation screen exists (T6), `run` is confirmed in the agent's own client, which asks before a tool that is not read-only. The write tools must not ship in a release before the Developer switch gates them (T4).

L9. T3, 2026-12-20, delegated to one writer (trigger: long-session context backstop) and checked by an independent verifier (Risk item 2). Verifier verdicts: S1, S2, S3, S5, S10 met; S4 partly (in-hub confirmation is T6, see L8). No blocker. Fixed from its findings, each with a test seen failing first: a part named twice in a plan ran twice and spent more than the estimate; the comparison paired in order and could miss a pair, now the pair sharing the most text goes first. Not fixed, on purpose: a test left `running` when the backend dies stays so (`repeat` still works); an unknown watched suggestion id is ignored; no cap on the number of parts. `src/backend/experiments/**` joined the `domain` zone of the architecture rules. T1 and T2 could not be committed alone: the gate refuses code nothing uses, so the three tasks share one commit.

L5. Scope check (anti-overengineering): 9 pieces kept, 0 cut, 4 deferred (listed above).

L10. Native review of c1fb64b, 2026-12-20, granted by the user, lenses risk and reliability: two blockers fixed in 0b3f6a7 (an edit for the instructions pass on a part that runs none is refused before any model call; a watched suggestion in none of the parts to test is refused at planning, which replaces "an unknown watched suggestion id is ignored" in L9). Approved and acknowledged. Notes left for later, none blocking: no backend confirmation before spending (T6), no cap on spend, a failed test reports no spend, `all` may plan a part that cannot be replayed. Fixed with T4: a `$` in an edit's new text was read as a replacement pattern.

L11. T4, 2026-12-20, delegated to one writer (trigger: long-session backstop). Decisions the writer made, kept: the switches are read and written at `/developer/switches`, in no module scope, so only the hub token flips them; agent status at `GET /observability/agent`, kept in memory since the backend started; migration 9 adds two columns to `preferences`. Metrics is now off by default. Mine: Progress shows its link to Metrics only while the Metrics switch is on. Differences from the mockup, on purpose: no info bar naming Datasets and Experiments (they do not exist yet, T5 and T6), "Token file" in place of "Client".

L12. T4 verified independently, 2026-12-20: no blocker (tools absent with the switch off and refused by name, only the hub token flips the switches, migration 9 keeps stored rows, the rebuilt settings routes give a byte-identical OpenAPI). Notes left: Metrics stays on screen until the user leaves it when its switch goes off; no test for an older server answering 404. The single T4 commit was over the native review's size budget, so it was split in three (server, bridge, screen) with the same final tree.

L13. T5, 2026-12-20, delegated to one writer (trigger: long-session backstop). Reuses the Metrics explore table and text block. Left out, on purpose: the "Sample data" pill, the decision date (the record has none), the selected suggestion shown first in the answer. Deferred: the list asks for each listed analysis to know whether every step was recorded (a count on the list read would replace it); "Copy reference" copies the suggestion id the agent's tools take.

L14. T6, 2026-12-19, delegated to one writer (trigger: long-session backstop). `test_run` left the agent's tools: `test_plan` and `test_repeat` only plan, and the user starts a planned test in the hub (routes `GET /experiments`, `GET /experiments/{id}`, `POST /experiments/tests/{testId}/start`, hub token only). Zod schemas shared by the server and the main process live in `src/shared/experiments`, so `.dharness/fallow.jsonc` lets `adapters` import `shared`. The rail tab went from 64px to 72px so "Experiments" fits. Left for T7 and T9: the canvas preview card, "Open analysis" and "Open suggestion", "Kept:", the report links, closing an experiment. Left out: the "Sample data" pill. Native reviews so far: c1fb64b (approved after one correction, 0b3f6a7), 5de7aff, 4d6ea15, 667e1cc, fe144fd+6b1e570 (approved); reviewed boundary 6b1e570.

L15. T6 checks, 2026-12-19. Independent verifier: no blocker (agent and module tokens get 401 on every start and read variant; two concurrent starts give one 200 and one 409; unknown id 404; OpenAPI of the earlier routes unchanged). Review of b35e9b7 (risk, reliability): approved. Notes left open: the three hub routes answer the hub token while the `experiments` switch is off (the screen is hidden then); the MCP error text after the move to `Problem` has no test of its own; IPC handlers do not check that ids are strings.

L16. User, 2026-12-19, verbatim: «No estaré disponible próximamente, entonces quiero que avances todo lo que puedas de las tareas restantes y que dejes las verificaciones nativas que necesitan mi permiso para el final.» So: T7 to T9 go on without stopping; each commit is assessed, and the review consents are asked together at the end. Pending consent so far: none due (9ac2328, b6a40c7 are under budget).

L17. T7, 2026-12-20, delegated to one writer (trigger: long-session backstop). Cut before the brief as unrequested: a version check on card changes (last write wins) and moving or resizing cards by the user. Migration 10 adds `canvas_card`. Agent tools `canvas`, `canvas_place`, `canvas_change`, `canvas_remove`; the hub alone stores a choice. Cards that show a test draw it from the stored test. Differences from the mockup that remain: no group labels or connector lines, the Progress card shows state and spend only (no per-step data is stored), the text card shows counts and the added suggestions (a result keeps no part text), cards are sparser than drawn. Left for T8: cards built by the agent and the comment on a card. Left for T9: "Finish session", the report, "Open analysis" and "Open suggestion".

L18. T8, 2026-12-20, delegated (long-session backstop). Card kind `built`: a title and at most 100,000 characters of HTML, drawn in `<iframe sandbox="" srcdoc>` whose document carries its own content security policy and the hub's style before the agent's markup; no sanitizer and no scripts. Migration 11 adds one comment per card, written by the hub alone and read by the agent with `canvas`. Independent verifier: no blocker (20 escape payloads in a real browser, 0 remote hits; forged `comment`/`choice` keys are stripped; migration keeps rows). Notes left open: the frame cannot navigate to a remote page only because of the renderer's own policy in `index.html` (hardening offered: `form-action` and `frame-src` in the card's policy, a `will-frame-navigate` handler); the cap counts characters, not bytes; a comment cannot be cleared and a card shows no mark that it has one; no cap on the number of cards.

L19. T9, 2026-12-20, delegated (long-session backstop). `POST /experiments/{id}/close` (hub token only; twice gives 409) and `GET /experiments/tests/{id}/record` (what the tests' record kept of a test; no new storage). Report, tests list and result screens (one part, text, step detail, whole analysis) read stored data only. Left out because the hub does not store it: cost per part, the "expected" reference column, evidence text per requirement, the starting-point row, the step inputs block, the bar chart. Not built: "Reopen session", "Repeat a test" on the report. S12 status: the fixed screens are close to the mockups; the canvas cards still read smaller and sparser than drawn (12px text at 74% zoom against about 14px at 80%), with no connector lines and a Progress card without steps. The final screens were not re-shot after the last fixes except the canvas.

L20. State at the end of the unattended run, 2026-12-20: T1 to T9 committed on `feature/experiments` (last code commit 0d9478a), nothing pushed. Review consent still to ask: T8 (27eeb29..56d5f64, assessed high). Not reviewed, medium under budget: 9ac2328, b6a40c7, eea4cc0, 00ad884, 1ef8a5b, 817ffd5, 87917c0, 0d9478a.

L21. 2026-12-20: review of T8 (27eeb29..56d5f64, lenses risk and reliability) approved and acknowledged after the user said «reintenta». The reviewer had failed because Gentle AI runs `claude` with `--setting-sources ""`, so it took the account default model (Fable 5.2, out of credits); setting `ANTHROPIC_MODEL=claude-opus-5-5` for the capture fixed it. Four reliability notes, non-blocking, at CanvasCardView.tsx:45-48, CommentBox.tsx:18-26, canvas.schema.ts:96 and :122.
