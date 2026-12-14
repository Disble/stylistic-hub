# stylistic-lint — Agent Instructions

Deterministic Spanish style checks (lexical echoes and cacophonies) with exact offsets, plus the gold corpus that measures the hub's static checks. A workspace package of the **Stylistic hub** monorepo, at `packages/stylistic-lint/`. **Spelling and grammar come from LanguageTool** (`odd/tasks/static-checks.md`, L17), a separate Java program the hub integrates; this package no longer has a dictionary or context rules. The hub (the repository root, the Windows backend of the Stylistic Word add-in) runs the style layer in-process on every analysis part before the model. It is also a terminal tool (`stylistic-lint check`).

Root cascade: the hub's `AGENTS.md` (repository root) → this file → `CLAUDE.md`. Where they differ, this file wins inside `packages/stylistic-lint/`.

Read this file first, then `docs/design.md` (what exists and why) and `docs/hub-contract.md` (what the hub relies on). Measurements behind every decision: `docs/measurements.md`. What to build next: `docs/roadmap.md`.

## Origin

Proposed and decided with the user in `odd/tasks/static-checks.md` at the repository root (specs S1–S11, decisions D1–D6, log L1–L20). Since L17 this package is the style layer, the tokenizer, the CLI and the gold corpus with its runner (task T13: the dictionary, the lexical layer and the context rules were removed). The hub side (LanguageTool download and process, `StaticChecker` port and adapter, the `static-check` step, step-1 findings with ids in the prompt) lives in the hub's `src/backend/` and `src/main/` and is a separate task.

## Hard rules (the hub depends on them)

1. **Offsets are UTF-16** code units into the exact string passed to `lint`. `text.slice(f.start, f.end) === f.text` holds for every finding. Never normalize the input before computing offsets (compare in NFC, slice the original).
2. **Deterministic.** Same text and options → same findings in the same order. The hub replays workflow steps and compares results. No randomness, no time, no environment.
3. **No I/O at run time in the library.** No file reads (the hub bundles the backend into one `entry.js`, so files beside modules do not exist), no network, no child processes, no native addons. Only `src/cli/` reads files.
4. **Precision first.** The findings are the model's input, not the writer's: the hub lists them in the model's prompt and the model decides what reaches Word (L16). A wrong finding misleads the model, so a rule that is not precise on the gold corpus is fixed or removed. A finding has a `replacement` only when the fix is certain. Never add a `replacement` to a rule without evidence in the gold corpus (`corpus/gold.jsonl`, `bun run corpus`).
5. **Stable contract.** `Finding` changes are additive only. Rule ids are never renamed or reused, and a removed rule's id stays retired: the hub stores them and counts vetoes per rule. **Retired ids, never to be reused:** `STYLE_DUPLICATE` (L16); `SPELL_UNKNOWN` and `SPELL_UNKNOWN_NAME` (the dictionary, L17); every context rule: `ES_HABER_A_VER`, `ES_HECHO_AUX`, `ES_POR_AHI`, `ES_INTERROGATIVE_ACCENT`, `ES_DEQUEISMO`, `ES_QUEISMO_DARSE_CUENTA`, `ES_QUEISMO_A_PESAR`, `ES_QUEISMO_SEGURO`, `ES_QUEISMO_ACORDARSE`, `ES_JAMAS` (L17). The gold corpus still holds expectations of retired ids: they are the reference against which the hub measures LanguageTool, and this package's runner skips them. `category` and `severity` use the hub's values. `Layer` stays a type with the single value `style`, so the contract is stable.
6. **Nothing is hidden.** No caps on the number of findings by default (user decision D2). An optional limit may exist, off by default.
7. **No overlaps.** `lint` never returns two findings that share a character. The hub's placement drops overlapping suggestions anyway.

## Design principle: do not reinvent the wheel

Inherited from the hub. Adopt a maintained tool before writing our own; when we write our own, record why in the custom-code table of `docs/design.md`. Adopted here: snowball-stemmers (Spanish stemmer); spelling and grammar are adopted too, as LanguageTool, in the hub. Ours: the echo window, the -mente rule, the tokenizer, the CLI, the gold corpus runner.

Never publish this package to npm or any registry. The hub consumes it as a Bun workspace package (`"stylistic-lint": "workspace:*"`), straight from `src/`, with no build step (`docs/hub-contract.md`).

Out of scope, on purpose: spelling and grammar (LanguageTool, integrated by the hub), any model call, anything about the writer's style profile, and converting offsets to the hub's `anchor`/`context` (that depends on the add-in's placement rules and belongs to the hub).

## Layout and conventions

Same conventions as the hub (formatting comes from the root Prettier config, `bun run format:check` at the root):
- Feature folders under `src/`, each with an `index.ts` barrel.
- Role suffixes `.types.ts`, `.constants.ts`, `.helpers.ts`, `.schema.ts`.
- Tests colocated as `*.test.ts`.
- Files under 500 lines.
- ESM with `.js` import specifiers.
- Named exports.
- The hub's dharness rules, enforced by the root ESLint: a main module holds only its exported functions; constants, types and helpers go in role files beside it; every top-level declaration has a JSDoc comment. fallow (dead code, duplication, complexity) and the coverage tiers (`coverage-tiers.json`: core, the CLI important) cover `src/` too. Run `bun run check` at the root as well as here.

```
src/
  index.ts            public API (anything not exported here is internal)
  finding/            Finding, Category, Severity, Layer, Span
  tokenize/           words with UTF-16 offsets, paragraph and sentence indices
  style/              the style layer: echoes, cacophonies
  linter/             createLinter: runs the style layer, removes overlaps, sorts
  memo/               memoize: the bounded per-form caches of the style layer
  cli/                stylistic-lint check (JSON, NDJSON, text)
scripts/              corpus-report, bench
src/types/            declarations for untyped dependencies (the hub's tsconfig.node.json includes src/, so its typecheck sees them)
corpus/gold.jsonl     gold corpus (575 cases of the writer's novel, labelled for every rule, retired ones included)
```

## Commands

```bash
# From packages/stylistic-lint/ (or from the root: bun run --filter stylistic-lint <script>)
bun run check            # typecheck + tests + gold corpus (run before every commit)
bun run test             # vitest
bun run corpus           # precision/recall of STYLE_ECHO, STYLE_CACOPHONY and STYLE_CLICHE; other rules' expectations are skipped; exit 1 on any mismatch
bun run bench            # a 1.2M-character manuscript cut into 12k parts, as the hub does
bun run build:cli        # standalone binary in out/ (bun build --compile)
bun run build:cli:win    # Windows .exe (cross-compiling may need network for the Bun runtime)
bun src/cli/main.ts check archivo.txt --format text
```

## Status

Done:
- **T1, T2:** the tokenizer, the style layer (echoes, cacophonies), the CLI, the gold corpus and its report, the bench. Adjacent duplicates were removed after the gold corpus (L16).
- **T4a:** wired into the hub as a Bun workspace (`docs/hub-contract.md`).
- **T13 (L17):** the lexical layer, the context layer, the embedded dictionary and nspell were removed. The -mente adverb check no longer needs a dictionary: base of at least 3 letters and a short exceptions list (`NOT_ADVERBS_IN_MENTE`), identical to the old check on the writer's whole novel and the gold corpus (`docs/measurements.md`).

Known: `bun run corpus` reports echoes on character names (the old lexical layer hid them by winning the overlap). The echo filters are tuned on the gold corpus under S11, in a later task.

Next: `docs/roadmap.md`.
