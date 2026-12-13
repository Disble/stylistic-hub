# What the hub relies on

The hub (the repository root) runs a `static-check` step in `analyzePartWorkflow` before the model call. The design and the decisions are in `odd/tasks/static-checks.md` at the root. This page lists what that design needs from this library. Breaking any of it breaks the hub.

## Use

- One `loadSpanishDictionary()` per backend process, shared by every linter (about 0.7 s and 75 MB).
- One `createLinter({ engine, userWords })` per writer word list. The hub creates a new one when the list changes, which is cheap because the engine is shared.
- `lint(partText)` once per analysis part. A part is up to 12,000 characters, cut at paragraph ends. A whole novel is about 100 parts.

## Guarantees

| Guarantee | Why the hub needs it |
|---|---|
| `start`/`end` are UTF-16 offsets and `text.slice(start, end) === f.text` | The hub turns each finding into an `anchor` and a `context` with `String.prototype.slice`. |
| Deterministic output | OpenWorkflow replays a step whose result it did not record; a replay must give the same suggestions. |
| No file, network or process access | The backend is bundled into one `entry.js` and runs in Electron's `utilityProcess`. |
| No overlapping findings | The add-in's placement (`placement.ts` in the hub) drops overlapping suggestions. |
| Stable `rule` ids | API v1 exposes `rule` on suggestions; the hub counts model vetoes per rule and adds a word to the writer's list when a `SPELL_UNKNOWN` suggestion is rejected. |
| `category` and `severity` use the hub's values | They go into the suggestion unchanged. |
| Additive changes only | The hub's API v1 is additive only; a breaking change here must land in the same commit as the hub code it breaks. |

## From a finding to a hub suggestion (done in the hub, not here)

| Finding | Suggestion |
|---|---|
| has `replacement` | `type: 'track-change'`, `suggestedText: replacement` |
| no `replacement` | `type: 'comment-only'`; the `suggestions`, if any, go into the justification |
| `message` | `justification` |
| `category`, `severity` | the same |
| `start`, `end` | `anchor = text.slice(start, end)`; the `context` grows word by word inside the paragraph until it is unique in the part |
| `rule` | the suggestion's optional `rule` (API v1, additive) |

The hub also lists the findings in the model's prompt with short ids (`s1`, `s2`, …). The model may veto one with a reason. Vetoes are recorded per `rule` and are the main signal for rules that need fixing: add the vetoed cases to `corpus/gold.jsonl`.

## How the hub gets the library: a Bun workspace

The hub is a monorepo: the hub app stays at the root, and this library is a workspace package at `packages/stylistic-lint/`. Nothing is published to npm or any registry, nothing is copied, and no other repository is involved (proposal L13). A change to the library and the hub code that uses it go in the same commit and through the same CI.

The package exports its TypeScript source (`"exports": { ".": "./src/index.ts" }`), so there is no build step: Vite (both `vite.server.config.ts` and electron-vite) transpiles it with the rest of the backend, and `tsc` checks it with the hub's options. It already compiles under the hub's `tsconfig.node.json` settings (`moduleResolution: Bundler`, `exactOptionalPropertyTypes`, …).

### Wiring checklist for the hub (task T4)

Done on `feature/static-checks` (2026-12-13, `odd/tasks/static-checks.md` L14). Every item below holds, plus what the checklist missed (next section).

1. **Root `package.json`:**
   - add `"workspaces": ["packages/*"]`;
   - add `"stylistic-lint": "workspace:*"` to **`devDependencies`**, not `dependencies`. It is bundled, like React and CodeMirror; `dependencies` is for what loads at run time beside the bundle (Pi, sherpa-onnx), and electron-builder packs everything listed there.
   - Run `bun install` and commit the root `bun.lock`.
2. **Vite:** do **not** add it to `serverExternals` or `mainExternals`. It and its two dependencies (nspell, snowball-stemmers) must be bundled. In a simulated monorepo with the server's Vite settings the bundle came to 1.7 MB with this package and its dependencies, mostly the embedded dictionary.
3. **Root tooling, each to check once:**
   - `bun run typecheck`: add `packages/stylistic-lint/src/**/*` to `tsconfig.node.json`'s `include`, or rely on it being reached through imports;
   - `bun run lint`: the hub's ESLint and dharness rules will see `packages/`; fix what they report, or scope them;
   - `bun run test`: decide whether the root vitest runs this package's tests, or CI runs `bun run --filter stylistic-lint check`;
   - `.fallowrc.json` (dead-code analysis) must know the package's public API is `src/index.ts`;
   - `coverage-tiers.json`: give `packages/stylistic-lint/src/` a tier (proposed: core, like `src/backend/analysis/`). Today `enforcedPrefixes` does not include it.
4. **CI** (`.github/workflows/ci.yml`): `bun install --frozen-lockfile` covers the workspace. Add `bun run --filter stylistic-lint check` so the gold corpus gates every push.
5. **Release:** the package ships inside `server-v*` (bundled), so it needs no release of its own. If `semantic-release-monorepo` should version it separately later, follow the `src/backend/` setup.

### What the wiring needed beyond the checklist

- **Installs stay hoisted.** With workspaces and lockfile `configVersion: 1`, Bun defaults to isolated installs: `node_modules/<name>` becomes a symlink into `node_modules/.bun/`. `scripts/release/pack-server.ts` zips regular files only, and electron-builder packs `node_modules` as folders, so the root `bunfig.toml` sets `linker = "hoisted"`.
- **The server's production install.** `build:server` copies the root `package.json` and `bun.lock` beside the bundle and runs `bun install --production --frozen-lockfile`. bun refuses a lockfile whose workspace is missing on disk, even a devDependency the production install skips. `scripts/release/build-server.ts` now also copies each workspace's `package.json` and `bunfig.toml`, and installs with `--filter <hub name>`, so the workspace's own dependencies (already inside `entry.js`) stay out of the zip. The production tree is the same as before the workspace, checked two levels deep.
- **The hub's rules apply to this package.** The dharness ESLint rules (strict colocation, JSDoc on every top-level declaration), fallow's dead-code, duplication and complexity checks, and the coverage tiers all run on `packages/stylistic-lint/src/`. The package's scripts are outside fallow, like the hub's own `scripts/`.
- **Decisions:**
  - the root Vitest runs this package's tests, so the coverage gate measures them;
  - the coverage tier is core, with the CLI important and the embedded dictionary infrastructure;
  - a fallow zone `stylistic-lint` that may import nothing from the hub;
  - `stylistic-lint` sits in fallow's `ignoreDependencies` until the backend adapter imports it.
- **Not yet bundled.** Nothing in `src/backend/` imports the package yet (the adapter is the next part of T4), so today's `entry.js` does not contain it. A throwaway entry built with the server's Vite settings gave a 1.7 MB bundle that ran from a folder with no `node_modules` and found the expected errors.
