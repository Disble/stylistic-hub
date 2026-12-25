# SonarCloud triage: Hub 1.15.2 stabilization

On `main` at `8329b84`, SonarCloud reported 53 unresolved findings (49 vulnerabilities and 4 bugs) and failed the security rating for new code. The source review identified 39 non-defects as reported and 14 hardening opportunities. This change addresses seven CI findings. It does not change SonarCloud dispositions, claim a passing gate, or replace dependency and runtime checks.

## Changes in CI

| Count | Rule | Disposition |
| ---: | --- | --- |
| 6 | `githubactions:S7637` | All six flagged `oven-sh/setup-bun@v2` references in `ci.yml` and `catalog.yml` now use the full commit resolved from the official `v2` tag. The installed Bun version is unchanged. |
| 1 | `githubactions:S6506` | The API contract job downloads the oasdiff archive over HTTPS only, pins its SHA-256, and checks it before extraction or execution. The hash matches the official v1.33.0 [checksums](https://github.com/oasdiff/oasdiff/releases/download/v1.33.0/checksums.txt) and [release asset](https://api.github.com/repos/oasdiff/oasdiff/releases/tags/v1.33.0). A missing or mismatched archive fails the job. |

When updating oasdiff, update `OASDIFF_VERSION` and `OASDIFF_SHA256` together from the upstream Linux AMD64 archive. When updating setup-bun, resolve the tag in the upstream repository and update the commit and version comment together.

## Reports that do not establish a defect

| Count | Rule / reported surface | Evidence and disposition |
| ---: | --- | --- |
| 9 | `tssecurity:S8707` — certificates and add-in root | Main supplies application-owned paths when it launches the backend. The certificate adapter uses fixed filenames under its configured directory. The add-in adapter's versioned asset paths come from installed or built HTML; the static mount confines request paths to its root, with existing boundary tests in `addin-routes.test.ts`. |
| 23 | `tssecurity:S8707` — packaging and catalog tools | `pack-component`, `catalog-entry`, `sign-catalog`, `update-key-list`, `addin-bundle-contract`, and `bundle-addin` receive paths from repository scripts, CI release configuration, or a local operator invoking the CLI. The reported LLM-to-CLI flow has no caller in the repository. Keep this review valid by not wiring these arguments to an untrusted caller. |
| 1 | `tssecurity:S8707` — SQLite backup directory | The directory is derived from the database path the app supplies at process launch; the backup filename uses the schema number and timestamp. |
| 1 | `tssecurity:S8702` — `VACUUM INTO` | The SQLite target is derived from that same local path; the string literal doubles embedded single quotes. |
| 1 | `tssecurity:S8706` — database connection string | `DatabaseSync` takes a filename supplied by local launch configuration, not a connection string. |
| 2 | `typescript:S9383` — module-switch health checks | Startup and refresh deliberately launch health checks in the background with rejection handlers. Rollback uses the returned checks and waits for them. Changing which paths await them would change startup behavior. |
| 1 | `typescript:S2871` — Library sort | The default order is deterministic for the schema's lowercase ASCII component IDs. A locale comparator would change behavior without fixing a flaw. |
| 1 | `typescript:S5850` — paragraph split | The pattern separately matches newline-terminated paragraphs and the final unterminated paragraph. Existing packing tests cover the intended cases. |

## Hardening not included

| Count | Rule | Why it stays open |
| ---: | --- | --- |
| 3 | `typescript:S4036` — executable lookup | `check-word-session`, `key-list`, and `bundle-addin` inherit executable lookup from their development or CI environment, not a hub request. Tighter executable discovery needs a Windows and CI compatibility check. |
| 3 | `githubactions:S6505` — install lifecycle scripts | The installs use the frozen lockfile. Disabling lifecycle scripts changes the build environment; first verify that the affected CI and packaging flows still get their required native components. |
| 1 | `Web:S7039` — inline styles | The renderer uses inline styles. `script-src` is still restricted to self, and the renderer is sandboxed with context isolation and no Node integration. Removing inline styles safely requires a separate UI compatibility pass. |
