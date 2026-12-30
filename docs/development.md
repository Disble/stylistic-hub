# Development

## Requirements

- Windows 10/11 x64
- [Bun](https://bun.com) 1.5+ (package manager and script runner; `lint` and `typecheck` use the `bun lint` and `bun check` built into 1.5)
- Node 24.15+ only for tooling that shells out to `node`; the app runs on Electron's bundled Node
- [Go](https://go.dev) on the PATH only to build the installer: `scripts/stage-dlexa.ts` runs `go install` for the pinned dlexa release. Development and running the hub do not need Go

The Electron binary downloads on first run (`bunx electron --version`).

## Commands

| Command | What it does |
|---|---|
| `bun install` | Install dependencies and the git hooks (lefthook) |
| `bun run dev` | Run the hub with hot reload |
| `bunx electron-vite dev -- --server <dir>` | Run the hub with a server build instead of the installed server component or the built-in backend: it forks `<dir>/entry.js` (for example `out/server` after `bun run build:server`), with no health check or rollback. Ignored by a packaged hub |
| `bunx electron-vite dev -- --module <id>=<dir>` | Serve a module build at `/m/<id>/` instead of the installed version of that module: `<dir>` (for example the add-in's `dist/`) must hold a `manifest.xml` with a `<Version>`, its token gets every [API scope](api.md#scopes), and it gets no health check, rollback or Word registration. Repeat the flag for more modules. It needs a server with module serving (the built-in backend or `--server`). Ignored by a packaged hub |
| `bun run build` | Build main, preload and renderer into `out/` |
| `bun run start` | Run the built app |
| `bun run build:server` | Bundle the Local server into `out/server/` and install its locked production dependencies beside it, the directory the server release packs and signs ([signed releases](signed-releases.md#scripts)) |
| `bun run ui:preview` | Serve the real renderer over invented data at `http://localhost:5199/` (`scripts/ui-preview/`); scenarios are query parameters, listed at the top of `preview.tsx` |
| `bun run ui:review --out <dir> [--query "tab=Workflow&real=1"] [--viewport 1440x900]` | With the preview running, click every control of a screen with real mouse input in Microsoft Edge (Playwright), fail on a covering layer, an exception, a console error or a blank screen, and save a screenshot per state into `<dir>`, which must be inside the system temp folder. Local only, never CI. Steps: the `ui-review` skill |
| `bun run check` | Format check, lint, typecheck and tests — run before every push |
| `bun run lint` | Lint with Bun's built-in `bun lint`, which reads `eslint.config.js` as it is ([Lint and typecheck](#lint-and-typecheck)) |
| `bun run typecheck` | Type check both projects with Bun's built-in `bun check`, which follows the references of `tsconfig.json` in one run ([Lint and typecheck](#lint-and-typecheck)) |
| `bun run test` | Unit tests (vitest) |
| `bun run addin:bundle [path]` | Builds an add-in checkout (default `../stylistic-addon`) with its `build:hub` script, or `build` when it has none, checks the build against [the add-in contract](addin-contract.md), points its manifest at the hub and copies its `dist/` into `resources/addin`, plus `Stylistic.docx`. Development only: the installer ships no add-in, and Word registers the downloaded module, not this copy; the backend still serves this folder at `https://localhost:41730` when it exists |
| `bun scripts/stage-word.ts [dir]` | Stages the Word directory into `dir` (default `out/word`, gitignored): the session loader plus its trigger document with the production add-in id, outside any content bundle. Run it once for development; `bun run dist` runs it before packaging |
| `bun scripts/stage-dlexa.ts [dir]` | Stages the dlexa executable into `dir` (default `out/dlexa`, gitignored): installs the pinned release `github.com/Disble/dlexa/cmd/dlexa@v0.1.1` for windows/amd64 with `go install` and a dedicated GOBIN, so Go verifies the module checksum. Needs Go; `bun run dist` and `bun run dist:dir` run it before packaging |
| `bun run check:providers [piDir]` | Sends one small structured call to every provider signed in on this hub (default `%APPDATA%/stylistic-hub/pi`); spends a few tokens per provider |
| `bun run prompt:tokens` | Prints the tokens of every fixed piece sent to the model (agent instructions, answer schema, prompts without the author's text, each norm section), against the recorded baseline, with the change of each piece and of a correction call with all norms. Counts use the Claude encoding of `ai-tokenizer` for every provider: they track growth, not a model's bill |
| `bun run prompt:tokens:update` | Records the current counts in `scripts/prompt-tokens/prompt-tokens.baseline.json`. The test suite fails while a prompt change is not recorded; commit the baseline with the change, so its diff shows the growth that change caused |
| `bun run keys:dev` | Write development signing keys, a signed `keys.json` and an empty signed catalog to `.dev-keys/` (gitignored, overwritten on every run); production builds never trust them, and the hub does not read them yet: an unpackaged hub checks the published catalog, and there is no `--catalog <file>` flag (deferred until the manual end-to-end run) |
| `bun run test:coverage` | Tests with the coverage tiers enforced (CORE 100%, IMPORTANT 80%) |
| `bun run release:server [--no-ci] [--dry-run]` | semantic-release for the Local server: version from the commits under `src/backend/`, `src/backend/CHANGELOG.md`, tag `server-vX.Y.Z`. Releases only from `main` (stable) and `dev` (test releases, `X.Y.Z-beta.N`), per [Git Flow](git-flow.md). Steps: the `release` skill |
| `bun run release:hub [--no-ci] [--dry-run]` | semantic-release for the hub: version from all commits, `CHANGELOG.md`, builds the installer, tag `hub-vX.Y.Z`; run it after `release:server` |
| `bun run dist` | Build the unsigned per-user NSIS installer into `release/` (production): the hub and its built-in backend only, no add-in. Stages the Word loader and its trigger document with `scripts/stage-word.ts` and the dlexa executable with `scripts/stage-dlexa.ts` (needs Go); a stale `out/addin` is never packed |
| `bun run dist:dir` | Same packaged hub as `dist` in `release/win-unpacked/`, without the NSIS installer (~35 s instead of ~55 s); use it to try the packaged hub during development. |

## Branches

Git Flow with `dev` as the development branch and `main` for releases: [git-flow.md](git-flow.md).

## Git hooks and the dharness gate

The project uses [dharness](https://github.com/Disble/dharness) as its development harness. `dharness sync` owns `.dharness/` and the marked blocks in `eslint.config.js`; re-run it after changing tooling and to detect drift.

- `pre-commit`: `dharness check` (ESLint with the dharness rules and react-doctor on the staged change, then fallow), plus Prettier and typecheck.
- `pre-commit` also runs the coverage-tier gate: `coverage-tiers.json` classifies every file under `src/main/` and `src/renderer/` (and `src/backend/` from T2 on). New files in those folders must belong to a declared feature.
- Mutation testing: `dharness mutate <path>` once a file's tests are green.
- `commit-msg`: Conventional Commits (`feat:`, `fix:`, `docs:`…).
- `pre-push`: the test suite.

## Testing screens that read from the local server

The window and the local server start independently, and the server restarts on updates and crashes, so a screen that reads from it cannot assume it is up when it mounts. Such a screen loads through `useServerLoad` (`src/renderer/server-ready/`): it loads only while `ServerStatus.state` is `running`, loads again when the server comes back, and treats "could not be reached" as "not ready" rather than as an answer.

- `fakeHub` always reports a running server. To test a server that is starting or restarting, use `serverLifecycle(STARTING)` from `src/renderer/fake-hub/` and move it with `set(...)`.
- **Every screen that reads from the server must be listed in `BACKEND_SCREENS` in `src/renderer/server-ready/server-ready.guard.test.tsx`.** The guard mounts each one while the server is not running yet and asserts that it waits without an error and loads once the server runs. Screens served by the main process alone (Library, Word, Provider, Server) do not need it.
- `window.hub.*` errors reach the renderer with Electron's `Error invoking remote method…` prefix; show them through `errorMessage`, which removes it.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main`, `dev`, `feature/**`, `release/**` and `hotfix/**`, and on pull requests to `main` and `dev`. The dharness gate is local only (it is not built for CI); CI sets `LEFTHOOK=0` and runs the checks as steps:

- **tested**: looks for the mark an earlier passed run left for the same git tree. A pull request that was up to date when its checks passed gives `dev` those exact files, so the push that releases them does not test them again. Different files, a failed lookup of the mark or a mark from a fork run everything.
- **static** (Windows): the steps of `bun run check` except the tests and coverage (`format:check`, `lint`, `typecheck`, `check:word`), then `bun run build`. The coverage tiers resolve through the dharness binary, so they are enforced by the local gate (the pre-commit coverage job and `bun run check`) and not in CI.
- **test** (Windows): the test suite split over four machines (`vitest --shard`).
- **check**: one result for the whole run. It passes when **static** and every **test** part passed, and then leaves the mark for 30 days, or when **tested** found that they did for this tree.
- **api-contract**: generates the API v1 OpenAPI document of the last `server-v*` tag and of the commit with `scripts/openapi-doc.ts` (no server is started), and runs [oasdiff](https://github.com/oasdiff/oasdiff) `breaking --fail-on ERR` on the pair. Removing a field, a route or a status from v1 fails it; additions pass. A breaking change goes in an `/api/v2` served alongside v1, never in v1. CI verifies the archive before extraction. To update oasdiff, change `OASDIFF_VERSION` and `OASDIFF_SHA256` together in `ci.yml`, using the upstream Linux AMD64 archive checksum. For a local check, verify that archive and run the same commands the job runs.
- **release**: only on a push to `dev` (beta prereleases) or `main` (stable), after the checks above pass or are reused. One Windows job runs `release:server` and then `release:hub`; semantic-release decides from the commits whether there is anything to release, pushes the release commit and tag, and creates the GitHub Release (the hub's with its installer). The installer carries neither the add-in nor the server: the hub downloads both.
- **catalog-entry**: after **release**, writes the released server and hub versions into `catalog/catalog.source.json` on `main` through one pull request per channel: the job merges a beta one and dispatches the Catalog workflow; a stable one waits for review ([signed releases](signed-releases.md#workflows-and-urls)).

SonarCloud analyses the repository automatically through its GitHub app, and `design/` is excluded from it through `.sonarcloud.properties`.

## Find in the profile

With the cursor in the profile editor (Live or Source), Ctrl+F opens a find bar built on CodeMirror's `@codemirror/search` (`src/renderer/profiles/find-bar/`; find only, no replace). Typing highlights every match and selects the first one at or after the cursor; Enter and Shift+Enter (or F3 and Ctrl+G) move between matches, the count reads "3 of 12" or "No matches", and Esc closes the bar and returns to the text.

## Profile conversation (Pi)

A follow-up sends the current profile (or open proposal) and the latest answered exchanges that fit the server's 4,000-character request field. The new message takes priority. Earlier turns include the user's request, an optional quote, Pi's summary and what happened to the proposal. They do not resend images, reasoning, errors or copies of earlier profiles. Keep and Undo resolve an edit, not the conversation.

Each profile has its own in-memory conversation for this Hub window. Switching documents or tabs leaves it available; closing the window discards it. While Pi works, **Cancel** stops the request and puts the message, quote and attachments back in the composer for editing. A canceled turn never becomes context.

Use **New chat** in the Pi header to clear only this profile’s conversation. Confirm with **New chat**, or dismiss with **Cancel**, Escape or a click outside. Finish or cancel an active request and choose **Keep** or **Undo** on any pending edit first. Resetting the chat does not save or revert the profile.

## Voice input (Pi)

The microphone button in the Pi composer transcribes on this computer; see the Voice input row of [architecture](architecture.md#components).

- **Where the model lives:** `%APPDATA%/stylistic-hub/voice/models/<manifest.id>/`. The Hub downloads weights only after consent and checks size and SHA-256. The installer contains no weights.
- **Change the model:** Edit `SPEECH_MANIFEST` in `src/main/voice/model/model.constants.ts` (revision, files, sizes, hashes) and add the id it replaces to `retired`; update `THIRD_PARTY_NOTICES.md`. The prompt reads its size from the manifest. A writer with the old model is offered the new one, and the retired folders are deleted after its first transcription with text. A model that needs another engine also replaces `src/main/voice/worker/transcribe-cpp/`.
- **Try it locally:** `bun run dev`, open Profiles and press the microphone in the Pi panel. The first press offers the download.
- **Engine check without the UI:** Fork the bundled voice worker from an Electron main script. Post `{ type: 'load', files }` with absolute paths keyed by the roles in `src/main/voice/model/model.constants.ts`. After `loaded`, post `{ type: 'transcribe', id: 1, samples }` with 16 kHz mono Float32Array samples and check the returned text.
- **Packaging:** Keep `transcribe-cpp` external. Electron Builder unpacks the platform DLLs and the Koffi addon so Windows can load them by path. See `THIRD_PARTY_NOTICES.md` for attribution.

## LanguageTool and Java (static checks)

The hub downloads a Java runtime (Temurin JRE 21, ~49 MB) and LanguageTool 6.6 (~252 MB, unpacked Spanish-only to ~150 MB) by itself on every launch where they are missing, in the background after the window is up; there is no prompt and no setting (the writer has no Java). They land in `%APPDATA%/stylistic-hub/languagetool/jre-<jre>-lt-<version>/` (`jre/` and `languagetool/`), through a `.partial` staging folder renamed into place after size and sha256 passed, so nothing partial is read as installed. Zips that passed their checks wait in `<id>.zips/` until the install succeeds, so a retry fetches only what is missing; a transfer that stalls for 60 s or sends more than the pinned size fails. A failure is logged in `update.log` (`languagetool download failed: ...`) and retried at the next launch. Delete the folder to see the download again. 

The server runs only while analyses need it (`src/main/languagetool-host/`): the backend asks the main process to start it, it listens on `127.0.0.1:41731` only, and it stops after ten minutes without a request and when the hub quits. Its output is appended to `languagetool.log` in the logs folder (the same folder as `server.log` and `word-session.log`); `languagetool listening on 127.0.0.1:41731` and any restart are in `update.log`. If the port is taken, the server exits and restarts with backoff while the analysis runs without it.

## Layout

```
src/
  main/       # Electron main process: window, tray, supervisor (desktop shell); index.ts only re-exports app.ts
  preload/    # contextBridge API exposed to the renderer as window.hub
  renderer/   # React + Fluent UI v9 screens (Home, Word, Obsidian, Profiles, Progress, Metrics, Workflow, Provider, Server, Library); main.tsx is the entry
  backend/    # local server in a utilityProcess; hexagonal, see architecture.md
  shared/     # types shared across processes
packages/
  stylistic-lint/  # Bun workspace package: Spanish style checks (echoes, cacophonies) and the gold corpus; spelling and grammar come from LanguageTool
```

The repository is a Bun monorepo (`"workspaces": ["packages/*"]`; no Turborepo or Nx). The hub consumes a workspace package from its TypeScript source as a `devDependency` (`"workspace:*"`), so Vite bundles it into `out/server/entry.js` and nothing is published. The root's typecheck, ESLint, Prettier, Vitest, coverage tiers and fallow cover `packages/*/src` like `src/`; each package also has its own `check`, which CI runs (`bun run --filter stylistic-lint check`). `bunfig.toml` keeps installs hoisted: with workspaces Bun would default to isolated installs, whose symlinked `node_modules` neither electron-builder nor the server zip can pack.

Every module follows dharness strict-colocation, which ESLint enforces with no suppression baseline: a module file holds only its exported functions and classes, and its types, constants, schemas and helpers live in role files beside it (`x.types.ts`, `x.constants.ts`, `x.schema.ts`, `x.helpers.ts`). A split module lives in its own folder `x/` with its tests, and its `index.ts` only re-exports, so importers keep `./x`. An entry script keeps its path and calls one exported function; its role files sit in a sibling folder named after it.

## Lint and typecheck

`bun run lint` and `bun run typecheck` run Bun 1.5's built-in `bun lint` and `bun check`; `bun run check` keeps its name and still runs the whole gate.

- `lint` is `bun lint`: it reads `eslint.config.js` as it is, so typescript-eslint, the dharness rules and react-hooks apply unchanged, and the problem list matches `eslint .` exactly (same files, rules and positions). Bun runs 102 of the rules natively and the rest in JavaScript (`bun lint --no-script --doctor`). `dharness check` still runs its own ESLint.
- `typecheck` is `bun check --no-script`, one run over the `tsconfig.json` references instead of `tsc --noEmit` twice. **`bun check` applies TypeScript 7.1 semantics**, while editors (and `dharness`, electron-vite and vitest) keep using the installed `typescript` package (5.9.3), so an editor may still report something `bun run typecheck` accepts or the reverse. Pass `--no-script` (as the script does) because `package.json` has a `check` script that runs the whole gate.
- `eslint` and `typescript` stay in `devDependencies`: `dharness check` runs ESLint, `dharness-eslint-plugin` and typescript-eslint load them, and the editor and the build tooling use the installed TypeScript. Nothing else is added: the built-ins need no `[lint]` section in `bunfig.toml` and write no `tsbuildinfo` (no `--incremental`).

## Pinned toolchain

electron-vite 5 requires Vite ≤ 7, and typescript-eslint requires TypeScript < 6.1. Versions are pinned exactly in `package.json`; upgrade them together and run `bun run check`.

Build size: the renderer libraries (Fluent UI, React) are `devDependencies` because Vite bundles them into `out/renderer`; anything in `dependencies` is copied into the installer's `app.asar` as raw `node_modules` (Fluent's icon package alone is ~47,000 files). Only modules the main process or backend load at runtime belong in `dependencies`.
