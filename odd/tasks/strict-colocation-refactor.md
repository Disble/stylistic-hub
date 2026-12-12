# Strict colocation: bring every remaining hub file to the dharness standard

Branch `refactor/strict-colocation` from `feature/profiles-section` (it needs the gates of `6a811e8`). Pure refactor: no behavior change. Strategy `ask-on-risk`; tests: vitest (`bun run check`, the pre-commit hook).

## Specs

- **S1**: User, verbatim: "Primero, completa la funcionalidad que yo te pedí. Pero lo vas a hacer con los gates activados, bien configurados y cumpliendo con el estándar que deberías cumplir. Y ya después de terminar eso, haces el refactor de todo lo demás. Lo vamos a hacer en ese orden." Every file listed in `eslint-suppressions.json` (99 files, 464 violations at the start) is brought into compliance with `dharness/strict-colocation` and `dharness/folder-ownership`, and `eslint-suppressions.json` is removed once it is empty.
- **S2**: User, verbatim: "entonces si barrels". A module split into role files (`.types.ts`, `.constants.ts`, `.schema.ts`, `.helpers.ts`) moves into its own folder, published by an `index.ts` that only re-exports, so importers keep their paths.
- **S3**: Behavior does not change. Existing tests stay green; only their imports and `vi.mock` paths move with the code. The API contract stays identical (oasdiff against server-v1.2.1 exits 0).
- **S4**: The commit gate passes for every commit: format, typecheck, `dharness check` (ESLint, react-doctor, fallow audit), and the coverage tiers.

## Tasks

| ID | Specs | Scope | Route | Status | Commit |
| --- | --- | --- | --- | --- | --- |
| R1 | S1–S4 | backend domain: `src/backend/{analysis,feedback,profile,ports}/`, `src/backend/check-providers.ts`, `src/backend/modules.ts` | delegated (parallel, disjoint) | done | `6bf4578` (with R2) |
| R2 | S1–S4 | backend adapters: `src/backend/adapters/` | delegated (parallel, disjoint) | done | `6bf4578` (with R1) |
| R3 | S1–S4 | main process: `src/main/*.ts` | delegated (parallel, disjoint) | done | `aa0ca04` (with R4) |
| R4 | S1–S4 | updates engine: `src/main/updates/` | delegated (parallel, disjoint) | done | `aa0ca04` (with R3) |
| R5 | S1–S4 | renderer screens: `src/renderer/` (except `profiles/`, `App/`, `hub-state/`, `fake-hub/`) | delegated (parallel, disjoint) | done | `e393c76`, `c9ac6de`, `5c12c8e`, `7294ee5`, `83013ca` |
| R6 | S1–S4 | `src/shared/` (except `bridge/`), `scripts/`, `electron.vite.config.ts`, `vite.server.config.ts` | delegated (parallel, disjoint) | done | `c7a7611` |
| R7 | S1, S4 | parent: prune and remove `eslint-suppressions.json`; update `coverage-tiers.json`, fallow zones and `docs/architecture.md` paths; run the full check; commit per area | inline | done | `0550e9c`, `ecb3c12` (test stability), closing commit |

## Log

- **L1** (2026-12-11, user's order): quoted in S1. The Profiles feature closed first (`6a811e8`, `81cdc1d`, `932691f`, `7d32043` on feature/profiles-section).
- **L2** (route): six writers run in parallel with disjoint edit surfaces, the Writer trigger's parallelism reason: each area has several files and well over 100 changed lines. Shared files have a single owner, the parent: `eslint-suppressions.json`, `coverage-tiers.json`, `.dharness/fallow.jsonc`, `docs/architecture.md`, `package.json`. Writers report the entries those files need.
- **L3** (decision): `src/shared/login/` is a copy of dhub's login (architecture table: "Keep in sync with dhub"). It is refactored like everything else, because the user asked for "todo lo demás"; its architecture row will say the hub's copy is split into role files and keeps dhub's behavior.
- **L4** (R2 done, writer report):
  - Moved into folders with barrels: `http/addin-routes/`, `http/app/`, `http/module-tokens/`, `openworkflow/engine/`, `pi/pi-llm/`, `sqlite/analysis-repository/`, `sqlite/feedback-repository/` and `tls/certificates/`.
  - Checks: the OpenAPI document is byte-identical before and after; vitest on the adapters ran 14 files, 202 tests green; eslint with no suppressions reports 0 problems.
  - Pending for R7:
    - Prune those 8 suppression entries.
    - Update `docs/architecture.md`: the module-tokens, pi-llm, certificates and addin-routes rows.
    - Update `docs/addin-contract.md:23`.
  - Sent to R3: `module-switch.test.ts:237` reads the old module-tokens path from disk, and a comment names it.
  - Sent to R4: a comment in `install.ts`.
  - R2 and R5 each ran one `git mv`, which staged a rename; the parent cleared the index (`git reset`, working tree untouched).
- **L5** (R4 done, writer report):
  - 13 files under `src/main/updates/` now comply: per-module folders with barrels, and the fixtures moved to `__tests__/`.
  - Checks: vitest ran 9 files, 120 tests green; eslint with no suppressions reports 0 problems.
  - Parent fix: `src/main/app/app.test.ts` imported `../updates/test-fixtures`; it now imports `../updates/__tests__/test-fixtures`.
  - Pending for R7:
    - Prune 13 suppression entries.
    - Repoint the coverage-tiers fixture overrides to `__tests__/`.
    - Update the `docs/architecture.md` updates row.
- **L6** (R6 done, writer report): 24 files comply.
  - **Moved into folders:** `src/shared/` (backend-messages, hub-origin, versions, login/login, login/external-link, signing/verify, signing/documents) and the library scripts (addin-document, addin-bundle-contract, keys/key-list).
  - **Entry scripts** stay at their paths, as one exported function called at the end, with role files in a sibling folder; the vite configs keep `export default defineConfig`, and their externals moved to `scripts/build-config/`.
  - **Checks:** vitest on shared and scripts, 108 green; build passes; each changed script ran in a harmless form; key and signing scripts were only typechecked and linted.
  - **Not exported anymore:** `LoginPromptOption`, `DistributiveOmit`, `Pending` (internal types fallow flagged) and `FORMER_ORIGIN_URL`.
  - **Pending for R7:** prune 24 entries; update the signing/shared coverage paths and the architecture rows for login, signing, shared and scripts.
- **L7** (R1 done, writer report): 26 files comply; the domain modules, ports and prompts now sit in folders, and the prompt text is identical to HEAD.
  - **`check-providers.ts`** stays as a thin entry calling `check-providers/` (`checkProviders(piDir)` returns the exit code), with 3 new helper tests. `modules/` moved; its zod call is now a helper.
  - **Checks:** vitest `src/backend` 288 green; eslint without suppressions reports 0 problems.
  - **Pending for R7:**
    - Prune the 26 suppression entries.
    - Add the fallow `backend` zone patterns `src/backend/check-providers/**` and `src/backend/modules/**`.
    - Update the architecture row for `parts.ts`.
    - Fix the leftover audit findings other writers may own (`newestBackup`, unused fixture, login and self-update types, high complexity in `WordScreen`, `rollBack` and `reduceLogin`, a stale suppression).
- **L8** (R7, final pass):
  - `bunx eslint . --prune-suppressions` emptied `eslint-suppressions.json`; it is deleted, and `bunx eslint .` exits 0 with no suppressions.
  - Coverage tiers follow `backend-host/`, `ipc-provider/`, `fake-hub/` and `updates/__tests__/`. The fallow backend zone covers `check-providers/**` and `modules/**`. Doc paths were rewritten to the moved files, and the login row notes the split (L3).
  - The full coverage gate found 5 files under 80% once the splits were measured separately (`pi-llm.ts`, `ModelPicker`, `PromptForm`, `ProviderSection`, `DetailsAside`). R2 and R5 added behavior tests; production code is unchanged.
- **L9** (hook stability): the hook runs typecheck, dharness and coverage in parallel, and under that load several unchanged tests timed out; each passed on its own.
  - `0550e9c`: vitest `testTimeout`/`hookTimeout` 20 s, and a `vitest.setup.ts` raising Testing Library's `asyncUtilTimeout` to 5 s (fallow `allowUnmatched` like the other tool configs). The ProviderScreen sign-in test now looks past the page's `aria-hidden`, which Fluent's tabster lifts on its own 250 ms timer.
  - `ecb3c12`: the profile conflict test waits for CodeMirror's analysis mark.
  - One `word-session` spawn test timed out once at 20 s; the retry passed.
- **L10** (commits): built in the temp worktree `../stylistic-hub-worktrees/colocation`, area by area, each through the full hook. The renderer is split into 5 commits because dharness received 168 staged paths in one command line, past the Windows limit.
- **L11** (review and verification):
  - Native review: `assess` over `7d32043..HEAD` (escalated, item 5) returned `review_due` high_risk; START stopped with `lens_context_budget_exceeded`, so no review authority exists for this range.
  - Independent verifier (item 5, release and signing scripts in `c7a7611`): a differential run of every entry script, old (`ecb3c12`) against new, with frozen time and throwaway keys. All scripts matched byte for byte except `build-server.ts`, whose header comment had swallowed the `node:child_process` import (`bun run build:server` failed with "execFileSync is not defined"). Fixed in `70e3a1b`; `bun run build:server` exits 0.
  - Gap: `tsconfig.node.json` does not include `scripts/`, so no typecheck covers them. Adding it now reports 6 errors that also exist on the base (`catalog-entry` types, missing `yazl` types); left as a follow-up.
