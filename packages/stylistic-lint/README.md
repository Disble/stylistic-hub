# stylistic-lint

Deterministic Spanish spelling and style checks with exact UTF-16 offsets. A workspace package of the Stylistic hub monorepo (in-process, before the model), also usable from a terminal.

- **Spelling:** RLA-ES 2.9 (es_EC) through nspell, with a replacement only when it is certain ("despues" → "después").
- **Context:** words that exist but are wrong where they stand: *haber si*, *he echo*, *por hay*, dequeísmo, queísmo, interrogatives without an accent, *jamas*.
- **Style:** lexical echoes by stem (in the style of word-smith's "Repeticiones"), adjacent duplicates, and -mente, -ción and -miento cacophonies.

## Library

```ts
import { createLinter, loadSpanishDictionary } from 'stylistic-lint'

const engine = loadSpanishDictionary() // ~0.7 s, once per process
const linter = createLinter({ engine, userWords: ['Kirito'] })

for (const f of linter.lint(text)) {
  // text.slice(f.start, f.end) === f.text
  console.log(f.rule, f.text, f.replacement ?? f.suggestions, f.message)
}
```

## CLI

```bash
# from packages/stylistic-lint/, or the compiled binary from `bun run build:cli`
echo "Vamos haber si despues lo he echo." | bun src/cli/main.ts check --format text
stylistic-lint check capitulo.txt --format ndjson --user-words personajes.txt
stylistic-lint check capitulo.txt --only estilo
```

Exit codes: 0 when there are no findings, 1 when there are findings, 2 on a usage or input error. Run `stylistic-lint --help` for every option.

## Development

`bun install` at the repository root, then `bun run check` here. Agents: read `AGENTS.md`.

## Licences

The dictionary is RLA-ES (MPL-1.1, one of its three licences); see `THIRD_PARTY_NOTICES.md`. This repository's own licence is not chosen yet (`UNLICENSED` in `package.json`).
