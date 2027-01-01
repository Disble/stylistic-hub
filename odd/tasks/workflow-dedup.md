# Reduce global Hub duplication and commit the Workflow canvas
Branch: feature/inquiry-alternatives at 9edb397; integrated via feature/workflow-dedup-local. Local only; delivery: ask-on-risk.
Checks: Fallow, Vitest and repository hooks. Local slices: backend features, wire contracts, renderer, downloads, then canvas.

## Specs
S1. «eso no es un bloqueante, manda a un worker a solucionarlo»; «no me seas rata, que baje global, por ese tipo de pensamiento semiimportistas es que se degradan esas métricas» — reduce duplication across the Hub, not just enough to clear `Duplication (3.2%) exceeds threshold (3.0%)`. Compare global line counts and percentages with the same Fallow command and pre-commit hooks.
S3. «los refactors se hacen siguiendo la arquitectura del proyecto, por si acaso, no se refactoriza como quiera» — verify feature ownership and dependency direction against `docs/architecture.md` and the configured boundary checks.
S2. «explicame por qué el canvas sigue sin commit» — context: the pending Workflow canvas belongs in its own local commit. Verify its five files against the saved diff.

## Tasks
T1 | S1, S3 | worker | done | c5704ec, HTTP and main wire contracts.
T3 | S1, S3 | worker | done | c1322a3, backend feature-local tool handling and schemas.
T4 | S1, S3 | worker | done | 56b1901, status subscriptions, chart and provenance presentation.
T6 | S1, S3 | worker | done | 2e3f35c, shared download lifecycle, item 4.
T5 | S1, S3 | parent | done | 2e3f35c integration checked against 9edb397.
T2 | S2 | parent | done | e127ac5, Workflow only.

## Log
L1. eso no es un bloqueante, manda a un worker a solucionarlo
L2. Clean baseline without the canvas: `bunx fallow@latest duplication --format json --quiet` exited 1, 1616/50215 duplicate lines (3.218%). 77 groups were hidden in the default display. The failed canvas hook reported the same duplicate line count. Reuse the existing tools and remove actual repetition, not the checks. The failing quality gate is the RED for this behavior-preserving refactor.
L3. 2027-01-01: no me seas rata, que baje global, por ese tipo de pensamiento semiimportistas es que se degradan esas métricas
L4. Scope: map all reported groups, consolidate actual repeated logic by responsibility, and explain residual duplication. Passing the ceiling alone is not the stopping rule.
L5. 2027-01-01: los refactors se hacen siguiendo la arquitectura del proyecto, por si acaso, no se refactoriza como quiera
L6. Fallow 4.2.0 diagnostics (--min-occurrences 2): 78 groups / 55 families / 70 files. Keep existing Zod and React mechanisms and feature-local code. Similar IPC registrations, adapters vs ports and unrelated constants are not a shared responsibility. No new dependency, generic dispatcher or blanket utilities.
L7. Group 9: the existing download adapter is shared by both downloads, but each repeats status, listener, single-flight, cancellation and byte progress code. Share only that in-process glue. Disk probes, staging, verification and cleanup remain feature-owned. Forecast ~900 changed lines; split main separately.
L8. T4 reduced duplicate lines by 131 in isolation. Independent verification: unchanged mount/refresh/unmount handling, chart structure and provenance labels; 42 tests passed. ESLint identified misplaced helpers despite the boundary check passing; colocate them in the existing feature helpers and a sibling result component. T6 isolated reduction: 24; 67 focused tests passed. Move its types to download.types.ts for strict colocation.
L9. ESLint and formatting passed after colocation fixes, 67 download and 42 renderer tests passed; the independent verifier cleared the download types. T4 normalized: 1508/50244 (3.00135%) alone. T3 verification found a search-only timestamp leak from an alternative source. RED: `numbers distinct http URLs` exposed the extra consultedAt. Kept field selection explicit in search/entry; 112 tests passed, ESLint, Prettier, typecheck and native review approved. T1: use a single shared recorded span schema, not separate nullable constructors. 82 tests and boundaries passed; independent verification measured 1445/50122 (2.883%) alone.
L10. Compared the full public GET /openapi.json from isolated copies of 9edb397 and T1. Both HTTP 200; byte-for-byte identical serialized documents (SHA-256 5215427e3e5ac29f347ffaa1ac5ce20234e64bc592b8491809bc40544c7aa1af).
L11. c1322a3, 304 changed lines, pre-commit passed (coverage 90 s), high/high_risk item 3, reviewed and approved (review-df20e54ca2c14d77). Local chain on feature/workflow-dedup-local. Integrated scratch preview: 1153/50218 duplicate lines (2.296%).
L12. Same seven characterization suites, 147/147 tests on 9edb397 and 147/147 on the combined preview. No CLI options changed. The two newly matched pairs are thin wrappers: specialist search and entry intentionally project different fields (L9); Word and Library retain different public return names over the same read hook.
L13. c5704ec, 606 changed lines including schema moves; hooks and 95 s coverage passed. High/high_risk item 3, review-d26d8a2d0ca92f5f approved. Preview ESLint/format passed on all 45 files and typecheck passed.
L14. T4 commit hook RED: AcceptedPerWeek.tsx 75% branch coverage vs 80%, line 39. Added a Fluent boundary test for the absent stack and weekly counts. Test passed; the focused coverage reporter rejected a partial include (1534 files missing), so the full gate runs unchanged.
L15. 56b1901, 587 changed lines with tests, coverage passed (87 s). High/high_risk item 3, review-973f65bb69143989 approved. No visual or contract changes requested in these components.
L16. 2e3f35c, 358 changed lines. Hooks passed (89 s coverage). High/high_risk item 4, review-4eaaead2764b6502 approved. Verify the combined branch before applying the canvas.
L17. Four separate local refactor commits, 1855 changed lines with tests, no publication.
L18. Fallow 4.2.0: 1616/50215 (3.218%) to 1153/50165 (2.298%), 463 fewer duplicate lines. Diagnostic pairs 78 to 62 groups, 55 to 45 families, 70 to 61 files. Retain explicit IPC channels and routes, separate adapters vs ports, feature-specific disk probes and unrelated constants, records and labels. No config edits, ESLint clean, audit: one inherited complexity finding, none new or worsened. 3513 tests passed across 328 files.
L19. Workflow files still matched the saved patch before integration.
L20. e127ac5: exact five-file patch, 121 changed lines, medium/under_budget (review not due). Final Fallow 4.2.0: 1153/50218 (2.296%). All 3513 tests in 328 files passed (71.93 s), 96.83% line coverage. Fast-forwarded feature/inquiry-alternatives locally. No tracked diff; no push.
