# Hub performance: Metrics and Workflow

Objective: Metrics and Workflow open fast. Branch `feature/observability-query` (worktree observability-capture).
Delivery: ask-on-risk. Runner: vitest (`bun run test`), measurements with a timing probe.

## Specs

- S1 The user, 2026-12-19: "neccesito que mejores el performance de las secciones de metrics y workflow, porque
  Metrics la primera vez se toma como 7~10 segundos". Acceptance: the time to a filled Metrics screen and to a
  filled Workflow screen, measured before and after on the same machine and data size, with the causes named by
  measurement. Fix only what the measurement shows.
- S2 The user's terminal showed, while Metrics loaded: "Error occurred in handler for 'hub:observability:totals':
  Error: The hub server could not be reached (ECONNREFUSED)" (also for 'hub:observability:author'), before
  "backend 1.7.0 listening on https://localhost:41730". Find out whether Metrics asks before the server listens and
  what it shows the user then; part of S1's measurement.

## Tasks

- [~] T1 (S1, S2) Measure, name the causes, fix them, measure again. Delegated (obs-perf, context backstop). The
  measured 2 s gap is fixed (running = the port accepts); the user's 7-10 s is not reproduced here, pending their check.
  Status: fixed for the 2 s gap (L4); the user's 7-10 s not reproduced here.

## Log

- L1 2026-12-19. The user: "ok, ahora neccesito que mejores el performance de las secciones de metrics y workflow,
  porque Metrics la primera vez se toma como 7~10 segundos" (screenshot: ECONNREFUSED for totals and author, then
  "backend 1.7.0 listening").

- L2 2026-12-19. Measurements. Probe: the backend bundled like the server component (vite SSR, Node 24) with
  synthetic invented data (observability.duckdb 2.9 MB, stylistic.db 0.5 MB), on its own port and temp folder;
  the main process's own API clients (`createObservabilityApi`, `createPipelineApi`, `createAnalysesApi`)
  asking as the renderer does, with `useServerLoad`'s retry; the renderer measured apart in the UI preview
  (mock data, Vite dev server, Edge). Not the real Electron app: its ports are fixed and held by the running hub.
  The probe's server skips only the fixed local-access listener (41732).

  | Case (ms, time to a filled screen)        | Before (retry 2000) | After (retry 250) |
  | ----------------------------------------- | ------------------- | ----------------- |
  | Metrics, cold hub start                   | 2311-2319           | 1315-1330         |
  | Metrics, opened again                     | 172-193             | 163-168           |
  | Workflow, cold hub start                  | 2041                | 1038              |
  | Workflow, opened again                    | 3-8                 | 3-8               |
  | Server start (process up / listening)     | ~830 / ~890         | same              |
  | Metrics cold, first DuckDB open + reads   | ~300 (reads 187-309)| same              |
  | Renderer, click to filled (preview)       | Metrics 347 then 216; Workflow 403 then 76 | same |

  The six Metrics reads go out together; on one DuckDB connection they finish within ~200 ms warm.

- L3 2026-12-19. Hypotheses and verdicts.
  - H1 (confirmed). The main process reports `running` at the fork (`status.started()` in `backend-host`),
    about 0.9 s before the backend listens, so Metrics and Workflow ask too early (ECONNREFUSED at 8 ms), and
    `useServerLoad` asks again only after `RETRY_MS = 2000`. Metrics asked at 8 ms, was refused, asked again at
    2015 ms and was filled at 2325 ms: 1.1 s of the 2.3 s is idle time between the listen (~0.9 s) and the
    retry. Workflow: 2041 ms for ~10 ms of work after the listen. Rejection threshold was an idle gap under
    200 ms. With the retry at 250 ms: 1.3 s and 1.0 s. The user sees the waiting state, not an error (S2: the
    error is only the main process's log line for each refused call).
  - H2 (rejected as a main cause). First DuckDB open and the native addon load: cold reads 187-309 ms against
    170-193 ms warm, about 115 ms extra.
  - H3 (rejected). Query volume or cost: 3 MB, six reads in ~200 ms warm.
  - H4 (rejected). Renderer work: 76-403 ms in the preview, one bundle, no lazy chunk on these screens.
  - H5 (not reproduced). The user's 7-10 s needs a backend start of 5-8 s there (each missed retry adds 2 s,
    plus the idle wait to the next one); here it starts in ~0.9 s (3.6 s once under load). The real hub also
    starts LanguageTool, the window and the Word checks together, which this probe does not. A slower start
    only widens the same quantization: the retry steps stay at 2 s. To confirm on the user's machine, the
    time between the `running` status and the `listening` line in the hub log, and the first successful read.
  - Extras not built: the overview's document list and the breakdown by document run the same query twice on
    open (measured ~100 ms, not a cause); the main process could also wait for the listen itself and stay
    quiet instead of logging each refused call.
  - Blocked: the fix is `RETRY_MS` 2000 to 250 in `src/renderer/server-ready/server-ready.constants.ts`, with
    the RED test `src/renderer/server-ready/use-server-load.test.tsx` (RED observed: the second load did not
    happen within 300 ms; GREEN after the change). Both are outside the writer's edit surface; reverted. The
    patch and test are kept in the probe's scratch folder.
- L4 2026-12-19. The lead: measure the user's real mode (`electron-vite dev --server <worktree>\out\server`).
  - H6 (rejected). Renderer in Vite dev mode, cold cache (a scratch `cacheDir`, the user's untouched): every
    screen is imported statically by `App.tsx`, so the whole app loads once (663 requests, 4.2 s, the app's
    boot, not a screen). First visits then cost 0 new requests (Metrics 144 ms, Workflow 65 ms, Metrics again
    109 ms). `@fluentui/react-charts` and `ai-tokenizer` were pre-bundled in that first load; no "optimized
    dependencies changed" line and no reload. `electron.vite.config.ts` needs no `optimizeDeps.include`.
  - H7 (rejected). The artifact `out/server/entry.js`, read only, with the fixed local port 41732 skipped by a
    preload hook (`net.Server.listen`), over the synthetic data: "listening" after 1044-1059 ms (three runs).
  - Fix: the main process reported `running` at the fork. `createBackend` now calls `status.started()` only when
    `waitForListen` (a loopback connect every 100 ms, `backend-host.helpers.ts`) succeeds, and stops waiting
    when the process exits first. The renderer already loads on the `running` change (`useServerLoad`), so
    `RETRY_MS` stays 2000 as the net for a restart. Works with every server version (no new message).
  - After (probe asks when the port accepts, as the renderer now does): Metrics cold 342-351 ms after the listen
    (~1.25 s from the fork; was 2311-2319), Workflow cold 30 ms after the listen (~0.9 s; was 2041), warm cases
    unchanged, no refused call.
  - Still unexplained: the user's 7-10 s. With a server start of 1 s here nothing measured reaches it; their
    start is slower (hub boot, LanguageTool, antivirus), and the old 2 s steps multiplied it. Their log's gap
    between the `running` change and the "listening" line would show it.
