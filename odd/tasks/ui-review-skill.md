# UI review skill

Objective: a project skill that reviews a UI change end to end before it is shown to the user, and a workflow step that runs it.
Branch: `feature/workflow-canvas` (tooling commits apart from the feature's). Delivery strategy: ask-on-risk. Test runner: vitest; Playwright drives the browser.

## Specs

- **S1 — A skill for end-to-end UI review.** User (2026-12-13): "Considerando todos los cambios que tocó hacerle a la UI después de que yo tuve que revisar a mano, considero que deberías tener un step de revisión end-to-end de la filtración. No sé, creo que sería bueno tal vez hacerlo como un skill." / "O sea, un skill y tal vez un paso de workflow, no sé. Te digo más por skill porque mucho de esto es como revisión con el modelo de visión, pero eso."
  It must catch the three failures of 2026-12-13:
  1. the Workflow screen did not follow the approved mockup ("Rechazado");
  2. a click blanked the window, reproducible only with real mouse input and the app's own `index.html`;
  3. the dev hub ran the installed server, so the new screen never appeared.
- **S2 — Playwright.** User: "Sobre lo de Playwright, sí, pues claro, si es que nos sirve, pues de una vez, ¿no?" It is a dev dependency, local only (the dharness rule: never CI).
- **S3 — A workflow step.** UI tasks close by running the skill (one line in `AGENTS.md`).

Cut by the anti-overengineering gate: CI runs and automatic pixel diffs (nobody asked for them).

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 Committed preview harness (the app's `index.html` styles, the real `App` over `fakeHub`, invented scenario data), Playwright driver (real clicks, covering-layer and console checks, screenshots per state), the skill, and the AGENTS.md line | S1 S2 S3 | delegated writer (context backstop) | done | this commit |

## Log

- **L1** (2026-12-13) The user's request, verbatim in S1 and S2. Risk: item 5 (a new dev dependency), so the work gets its own commit.
- **L2** (2026-12-13) T1 done by a delegated writer:
  - `scripts/ui-preview/`: the preview, with the page styles injected from `src/renderer/index.html` so they cannot drift, and the Playwright driver (Edge channel, real clicks, covering-layer, console and empty-`main` checks);
  - `bun run ui:preview` and `bun run ui:review`;
  - `.claude/skills/ui-review/SKILL.md`, a line in `AGENTS.md`, and two rows in `docs/development.md`.

  Revert proof: with the 3ad20ee fix undone by hand the driver FAILs ("covering layer ... `fui-FluentProvider` ..., outside the app"); with the fix restored it PASSes. Parent spot check: `ui:review` on Workflow `real=1`, 13 controls clicked and 14 screenshots, PASS. fallow ignores `scripts/**`; no rule was weakened. Risk: item 5 (new dev dependency `@playwright/test` 1.66.0, local only). The revert proof and the parent's run are its verification.
