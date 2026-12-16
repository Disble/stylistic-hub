# Live analysis on the Workflow canvas

Objective: the Workflow canvas shows a running analysis as it happens. It reuses the progress the add-in already polls, without a stream.
Branch: `feature/workflow-live`, from `feature/workflow-canvas` (ff1f6e6, PR #55). Delivery strategy: ask-on-risk. Test runner: vitest.

## Specs

- **S1 — Reuse the add-in's progress, by polling.** User: "recientemente se agregó para add-on una forma de poder saber el estado del workflow prácticamente en tiempo real. Yo preferiría que se reutilice o se adapte eso también para Canvas." / "Entonces que se vaya como el plan original. Sin stream."
  - The canvas reads the same `GET /analyses/{analysisId}` data the add-in polls (`status`, `chunks[].status`, `progress: { pass, section }`, see `docs/api.md` "Analyzing a document").
  - No SSE, no new transport.
  - The add-in's contract does not change.
- **S2 — The hub finds the running analysis.**
  - New route `GET /analyses?status=running`. It answers the running analyses, each in the same shape as `GET /analyses/{analysisId}`, plus the document's title (`documentTitle`, `null` when the document has none). Most recent first.
  - The route belongs to no module scope: only the hub's own token reaches it, as with `GET /profile/proposal/capabilities`.
  - Additive. A hub that gets 404 (an older server) shows no live state.
- **S3 — The running state, as in the approved mockup** (`Running.dc.html`, which renders `Main.dc.html` with `scenario="running"`). For the running analysis (the most recent, when there are several):
  - **Banner** above the canvas (`role="status"`): "Analyzing «{documentTitle}» · section {k} of {n}. You can keep writing in Word." When there is no title: "Analyzing your document · section {k} of {n}. …" (assumption: the mockup has no untitled case).
  - **Badges per step,** derived from groups and order, never from step names (P2):
    - input and analysis steps before the working one: "Done";
    - the working step: "Working";
    - output steps: "Next";
    - learning steps: "Later";
    - on-request steps: none.
  - **The working step** is the analysis step whose id equals `progress.pass`. While `progress` is `null` and the analysis runs, it is the first analysis step (Quick checks, which runs first). Assumption.
  - **On the working card:** the model line gains " · section {k} of {n}", and a 4px progress bar fills {k}/{n} (the mockup shows 37% for 3 of 8).
  - **The panel** shows "An analysis is running. Changes you make here apply to the next one." above its content.
  - **k and n:** n = `chunks.length`; k = the chunks no longer `queued` or `running`, plus 1, capped at n.
  - **Polling:** every second while the Workflow screen is open. When the analysis settles, the live state disappears at the next poll.
  - **Pixel-perfect** against `C:\Users\User\AppData\Local\Temp\claude\s\267409775945\scratchpad\wf-canvas\project\Main.dc.html` (scenario `running`), checked with the `ui-review` skill.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 Backend: `GET /analyses?status=running` (repository read of running rows, `documentTitle`, scope: hub token only), tests, `docs/api.md` | S2 | delegated writer A (parallel units, disjoint surfaces); Risk: item 2 (a route's scope) | done, verified | fd91938 |
| T2 Hub chain and canvas: `analyses-api` client, IPC, bridge, preload, fake-hub, the running state on the Workflow screen, a `scene=running` preview scenario, ui-review | S1 S3 | delegated writer B (parallel with T1) | done | 7444b36 |
| T3 Independent verifier over T1 (scope), then a seam check: full suite | S1-S3 | verifier | done, no blockers | this commit |

## Log

- **L1** (2026-12-13) User: "Verás, sobre el análisis en curso sobre el Canvas… Nosotros manejamos en nuestro proyecto patrones de diseño de código y también arquitectura de software. Dentro de esto, una de nuestras prioridades siempre ha sido la reutilización de código y componentes. Y recientemente se agregó para add-on una forma de poder saber el estado del workflow prácticamente en tiempo real. Yo preferiría que se reutilice o se adapte eso también para Canvas."
- **L2** (2026-12-13) The user asked whether a stream would be better (timeouts, precision). Parent's answer: polling has no long request to time out; a stream would add a second path, because `GET /analyses/{id}` stays for the result, for reconnecting and for older add-ins; and progress has only six states. User: "Entiendo ya. Entonces que se vaya como el plan original. Sin stream. … Terminas de desplegar la beta y inicias automáticamente con lo siguiente de el tiempo real para el canvas."
- **L3** (2026-12-13) Anti-overengineering gate.
  - Kept: S2's route (the hub never learns the analysis id), the title (it is in the mockup's banner), k/n from `chunks` (no contract change).
  - Deferred: showing several analyses at once (unmeasured), and live state on other screens.
  - Cut: SSE (L2).
- **L4** (2026-12-13) T1 done.
  - Writer A found that `scopeOf` mapped `/api/v1/analyses` to the `analyses` scope, so an add-in token would have reached the list. The parent extended its surface to `module-tokens/**` and `app.test.ts`.
  - `scopeOf` now gives the bare path no scope.
  - RED: the refusal row failed; GREEN: 586 backend tests.
- **L5** (2026-12-13) T2 done.
  - Writer B built the client, the IPC, the bridge, the canvas live state and `scene=running`.
  - The parent moved the IPC to `src/main/ipc-analyses/`, following the `ipc-pipeline` naming, wired it in `src/main/app/app.ts`, and mocked it in `app-word-session.test.ts`. The seam check had failed 8 tests there.
  - The parent also gave the Fast mode switch the same fixed 40px width as the Quick checks one, so its description wraps as in the mockup.
  - Seam check: 170 files and 1732 tests green. ui-review on `scene=running`: PASS, 17 controls.
  - Side by side with the mockup's running scenario: the banner, badges, chip, bar and panel note match.
  - Assumptions taken from the mockup: curly quotes around the title, and a 37% bar for 3 of 8. A failed poll drops the live state.
  - RED was observed only for the screen tests; the helpers, client and IPC were written together with their tests.
- **L6** (2026-12-13) T3: the independent verifier found no blockers. S1 PASS, S2 PASS. S3 PARTIAL only because it did not rerun the UI, which the parent checked in L5.
  - It probed 35 path variants against the ff1f6e6 `scopeOf`: only the bare `/api/v1/analyses` lost the `analyses` scope (add-in 401, hub 200), and no path the add-in uses changed.
  - Its note: `/analyses/` keeps the `analyses` scope but has no route, so both tokens get 404. It would matter only if non-strict trailing-slash matching were enabled. The verifier calls it low risk and not a blocker, so per the anti-overengineering gate it is not done.
  - Its probes are already covered by the `app.test.ts` refusal row and the regression test for `GET /analyses/{id}` and `POST /analyses/{id}/cancel`.

