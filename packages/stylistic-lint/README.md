# stylistic-lint

Deterministic Spanish style checks with exact UTF-16 offsets, and the gold corpus that measures the hub's static checks. A workspace package of the Stylistic hub monorepo (in-process, before the model), also usable from a terminal.

**Spelling and grammar come from LanguageTool**, a separate program the hub integrates (`odd/tasks/static-checks.md`, L17). This package is the style layer plus the gold corpus:

- **Style:** lexical echoes by stem (in the style of word-smith's "Repeticiones") and -mente, -ción and -miento cacophonies. No dictionary and nothing to configure.
- **Gold corpus:** `corpus/gold.jsonl`, 575 cases from the writer's novel. It still holds the expectations of the retired spelling and context rules, as the reference for measuring LanguageTool.

## Library

```ts
import { createLinter } from 'stylistic-lint'

const linter = createLinter({ neverMark: ['faro'] })

for (const f of linter.lint(text)) {
  // text.slice(f.start, f.end) === f.text
  console.log(f.rule, f.text, f.message)
}
```

## CLI

```bash
# from packages/stylistic-lint/, or the compiled binary from `bun run build:cli`
echo "El silencio de la casa era un silencioso castigo." | bun src/cli/main.ts check --format text
stylistic-lint check capitulo.txt --format ndjson --never-mark leitmotiv.txt --echo-window 20
```

Options: `--format json|ndjson|text`, `--never-mark <file>`, `--echo-window <n>`, `--help`, `--version`. Exit codes: 0 when there are no findings, 1 when there are findings, 2 on a usage or input error.

## Development

`bun install` at the repository root, then `bun run check` here. Agents: read `AGENTS.md`.

## Licences

Only snowball-stemmers (ISC) is a runtime dependency; see `THIRD_PARTY_NOTICES.md`. This repository's own licence is not chosen yet (`UNLICENSED` in `package.json`).
