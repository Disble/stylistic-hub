# stylistic-lint — Agent Instructions

Deterministic Spanish spelling and style checks with exact offsets. A workspace package of the **Stylistic hub** monorepo, at `packages/stylistic-lint/`. The hub (the repository root, the Windows backend of the Stylistic Word add-in) runs it in-process on every analysis part before the model. It is also a terminal tool (`stylistic-lint check`).

Root cascade: the hub's `AGENTS.md` (repository root) → this file → `CLAUDE.md`. Where they differ, this file wins inside `packages/stylistic-lint/`.

Read this file first, then `docs/design.md` (what exists and why) and `docs/hub-contract.md` (what the hub relies on). Measurements behind every decision: `docs/measurements.md`. What to build next: `docs/roadmap.md`.

## Origin

Proposed and decided with the user in `odd/tasks/static-checks.md` at the repository root (specs S1–S7, decisions D1–D6, log L1–L13). This package implements the library side of that proposal (tasks T1, T2, T3, T8). The hub side (T4–T7: workspace wiring, port, adapter, workflow step, API field, word list, verification) lives in the hub's `src/backend/` and is a separate task.

## Hard rules (the hub depends on them)

1. **Offsets are UTF-16** code units into the exact string passed to `lint`. `text.slice(f.start, f.end) === f.text` holds for every finding. Never normalize the input before computing offsets (compare in NFC, slice the original).
2. **Deterministic.** Same text and options → same findings in the same order. The hub replays workflow steps and compares results. No randomness, no time, no environment.
3. **No I/O at run time in the library.** No file reads (the hub bundles the backend into one `entry.js`, so files beside modules do not exist), no network, no child processes, no native addons. The dictionary is embedded in `src/dictionary/es-ec.generated.ts`. Only `src/cli/` reads files.
4. **Precision first.** A finding has a `replacement` only when the fix is certain. That becomes a track change in Word. Anything less certain is a comment with `suggestions`. Never add a `replacement` to a rule without evidence in the gold corpus (`corpus/gold.jsonl`, `bun run corpus`).
5. **Stable contract.** `Finding` changes are additive only. Rule ids are never renamed or reused: the hub stores them, counts vetoes per rule and keys the writer's word list on `SPELL_UNKNOWN`. `category` and `severity` use the hub's values.
6. **Nothing is hidden.** No caps on the number of findings by default (user decision D2). An optional limit may exist, off by default.
7. **No overlaps.** `lint` never returns two findings that share a character (lexical > context > style). The hub's placement drops overlapping suggestions anyway.

## Design principle: do not reinvent the wheel

Inherited from the hub. Adopt a maintained tool before writing our own; when we write our own, record why in the custom-code table of `docs/design.md`. Adopted here: nspell (Hunspell engine), RLA-ES 2.9 (dictionary), snowball-stemmers (Spanish stemmer). Ours: the context rules, the echo window, the accent-only replacement rule, the tokenizer, the CLI.

Never publish this package to npm or any registry. The hub consumes it as a Bun workspace package (`"stylistic-lint": "workspace:*"`), straight from `src/`, with no build step (`docs/hub-contract.md`).

Out of scope, on purpose: LanguageTool (Java, does not fit the hub's stack), any model call, anything about the writer's style profile, and converting offsets to the hub's `anchor`/`context` (that depends on the add-in's placement rules and belongs to the hub).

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
  dictionary/         embedded RLA-ES es_EC + nspell loader (SpellEngine)
  lexical/            layer 1: dictionary, names, acronyms, accent-only replacement
  context/            layer 2: rules over neighbouring words (CONTEXT_RULES)
  style/              layer 3: echoes, adjacent duplicates, cacophonies
  linter/             createLinter: runs the layers, removes overlaps, sorts
  memo/               memoize: the bounded per-form caches of the lexical and style layers
  cli/                stylistic-lint check (JSON, NDJSON, text)
scripts/              embed-dictionary, corpus-report, bench
dictionaries/es_EC/   upstream RLA-ES 2.9 files and licences
src/types/            declarations for untyped dependencies (the hub's tsconfig.node.json includes src/, so its typecheck sees them)
corpus/gold.jsonl     gold corpus (seed: 29 cases)
```

## Commands

```bash
# From packages/stylistic-lint/ (or from the root: bun run --filter stylistic-lint <script>)
bun run check            # typecheck + tests + gold corpus (run before every commit)
bun run test             # vitest
bun run corpus           # precision/recall per rule; exit 1 on any mismatch
bun run bench            # a 1.2M-character manuscript cut into 12k parts, as the hub does
bun run build:cli        # standalone binary in out/ (bun build --compile)
bun run build:cli:win    # Windows .exe (cross-compiling may need network for the Bun runtime)
bun run embed:dictionary # regenerate src/dictionary/es-ec.generated.ts after replacing dictionaries/es_EC/
bun src/cli/main.ts check archivo.txt --format text
```

## Status

Done (all tests, typecheck and the seed corpus pass):
- **T1:** lexical layer, the embedded dictionary, the CLI, the corpus and its report, the bench.
- **T2:** echoes, adjacent duplicates and cacophonies (-mente, -ción, -miento).
- **T3, the first 10 rules:** *haber si*, *he echo*, *por hay*, interrogatives after ¿/¡, dequeísmo, four queísmos and *jamas*.

- **T4, first part:** wired into the hub as a Bun workspace (`docs/hub-contract.md`).

Next: `docs/roadmap.md`.
