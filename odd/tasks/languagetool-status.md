# Spelling and grammar engine status in the onboarding

Objective: the LanguageTool download (Java 21 + LanguageTool 6.6, about 301 MB, started by the hub at launch) shows its state on Home's onboarding and on the Local server screen, with progress and a retry.
Branch: `feature/languagetool-status`, from `origin/dev` (b053c01). Delivery strategy: ask-on-risk. Test runner: vitest.

## Specs

- **S1 — Visible on Home's onboarding.** User: "Yo pienso que el onboarding debería mejorarse y incluir la descarga de el lenguaje tool… Debería ser eso parte del onboarding." / "en ningún lado me sale que está descargado y que está listo para usarse."
  - "Next steps" gains a fourth step: "Spelling and grammar checks ready". The caption becomes "N of 4 done".
  - While downloading, the step shows "Downloading · {received} of {total} MB" with a progress bar, 2 px tall and 120 px wide.
  - When the download failed, it shows "Download failed: {reason}." and a small "Try again" button.
  - When ready, it shows the done check.
  - The "Stylistic is ready in Word" card is unchanged: the step does not count for it.
- **S2 — Visible on the Local server screen.** User: "Tenemos incluso una sección de local server donde tenemos algunas cartas que nos sirven para ver el estado de las cosas, pero tampoco está allí."
  - "Services" gains a fourth card, "Spelling and grammar".
  - Badge: "Downloading {pct}%", "Ready", "Failed" or "Not downloaded".
  - Line 1: "LanguageTool 6.6 with Java 21 · on this computer".
  - Line 2: "Checks spelling and grammar before the AI review. About 300 MB, downloaded once."
  - A 2 px progress bar while downloading.
  - On failure, "Download failed: {reason}." and "Try again".
- **S3 — Try again and the progress bars.** User, after the gate trimmed them: "El botón try again, la barra de carga, sí me gustaron. Tal vez las partes de texto redundante, pues podríamos reducir, pero pues allí yo los regresaría."
  - "Try again" calls the existing `LanguageTool.ensure()`.
- **S4 — Reuse.**
  - The status reaches the renderer the way the voice model's does: `main/voice/ipc/ipc.ts`, the `voice.*` bridge entries, and a push channel plus an initial read.
  - `src/main/languagetool/` is consumed as it is (the static-checks session owns it).
- **Reference:** the approved mockup https://claude.ai/artifact/CVQ9XyPhE5GNxRUqdpMHiX (slug `5d0b9da1-d36c-47fe-be74-3996ad0458b8`).
  - PNGs: `C:\Users\User\AppData\Local\Temp\claude\s\267409775945\scratchpad\onboarding-mock\*.png`.
  - Pixel-perfect, checked with the `ui-review` skill.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 IPC and bridge for the LanguageTool status and retry; Home step; Server card; preview scenarios; ui-review | S1-S4 | delegated writer (context backstop) | done | this commit |

## Log

- **L1** (2026-12-13) User's request. "No me gusta que la única forma de descargar el Java Language Tool sea mandando a ejecutar por primera vez… un nuevo analisis… el onboarding debería mejorarse y incluir la descarga… https://github.com/Gentleman-Programming/gentle-shell-gpui… podemos mejorar el onboarding que ya existe en Home para poder tener todo configurado… parte de las bases de este proyecto es que sea fácil de usar y que el usuario tenga que hacer lo menos posible."
- **L2** The parent checked the code: the download already starts at hub launch (`src/main/app/app.ts:300`). The LanguageTool server starts only when an analysis wants it. The user: "aún así seguiría estando mal porque no se me ha informado."
- **L3** Gentle Shell study: a probe-then-skip checklist, honest progress, retry.
  - The first mockup carried unasked extras. The user asked: "¿Has pasado esta propuesta por la skill de anti sobre ingeniería?"
  - The gate cut the ready bar, the card variants, the bars and "Try again".
  - The user restored "Try again" and the bars, and kept the text trims (S3).
- **L4** Risk: none expected (UI and IPC only; no data, no auth, no contract).
- **L5** (2026-12-13) T1 done.
  - Built: `src/main/ipc-languagetool/` (status, retry → `ensure()`, push), the `languageTool.*` bridge, `useLanguageToolStatus`, the Home fourth step (an optional `detail`/`state` on `StepList`), the Server "Spelling and grammar" card (an optional `children` on `Service`), and an `lt=absent|downloading|failed|ready` preview scenario.
  - RED: 13 renderer tests, plus the IPC.
  - Checks: full suite 1746 green; coverage gate clean; ui-review PASS on Home and Server, downloading and failed.
  - The parent compared Home failed and Server downloading side by side with the mockup: they match. Only the preview's Word data differs ("Not added").
  - Risk: none (UI and IPC; `StepList` and `Service` gained optional props only).

