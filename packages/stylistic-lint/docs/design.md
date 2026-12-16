# Design

> **Since L17 (`odd/tasks/static-checks.md`) spelling and grammar come from LanguageTool**, which the hub integrates. This package keeps the style layer, the tokenizer, memo, the CLI and the gold corpus. The dictionary layer (nspell, RLA-ES 2.9) and the context rules (10 rules, ids retired, see `AGENTS.md` rule 5) were removed in T13; the sections about them in earlier versions of this page are in git history.

## Pipeline

```
text ─► tokenize (UTF-16 offsets, paragraph, sentence) ─► style (echoes, cacophonies) ─► remove overlaps ─► sort ─► Finding[]
```

`createLinter(options)` builds the style layer once; `lint(text)` runs it. There is nothing to load: no dictionary, no engine.

## The style layer

- **`STYLE_ECHO`** (word-smith's "Repeticiones"):
  - Words are compared by their Snowball Spanish stem, so «silencio» and «silencioso» match.
  - Skipped: function words (a curated list), words shorter than `echoMinLength` (5) and the `neverMark` list.
  - A finding is raised when the same stem reappears within `echoWindow` (30) content words in the same paragraph.
  - `related` points at the earlier word.
  - Comment, severity low.
- **Adjacent duplicates: removed.** `STYLE_DUPLICATE` is a retired id. Its replacement, the word once, broke «¿Que qué?», a legitimate repetition (DPD *que* §2.10), in the writer's novel; the model handles real doubled words (L16).
- **`STYLE_CACOPHONY`:** two -mente adverbs, or two -ción or -miento words, within 6 words in the same sentence.
- **`STYLE_CLICHE`:** a worn-out phrase from `CLICHES` (word-smith's Spanish pack, cut to the 24 phrases precise on the writer's novel). It wins over an echo inside it («de oreja a oreja»).
  - A -mente word counts as an adverb when what precedes *-mente* has at least 3 letters («rápida-mente») and the word is not in `NOT_ADVERBS_IN_MENTE`: adjectives («vehemente», «clemente») and subjunctives of -mentar verbs («lamente», «alimente»). This replaced a dictionary lookup (`engine.correct(base)`) in T13; on the writer's whole novel (107 parts) and the gold corpus it gives the identical findings (`docs/measurements.md`).
  - Comment, severity low.

## word-smith's categories (user's list, proposal L8)

| word-smith | Here |
|---|---|
| Repeticiones | `STYLE_ECHO` (done) |
| Palabras duplicadas | Left to the model (`STYLE_DUPLICATE` removed, L16) |
| Errores frecuentes | LanguageTool (L17); the 10 context rules were removed |
| Clichés | `STYLE_CLICHE` (done): 24 measured phrases from word-smith's pack, matched by their written-out forms |
| Muletillas | Not built: nobody asked for it (odd/tasks/static-checks.md L32) |
| Diálogo | Open decision D5: Spanish dialogue punctuation with the raya |
| Voz pasiva, Pronombres ambiguos | Left to the model in the hub |
| Ritmo de las frases | Not here: a measure across many sentences, not an error with one place in the text |

## Decisions and their reasons

- **TypeScript, not Go.** The hub calls the library in-process. A Go binary would need a supervised child process on Windows, a conversion between UTF-8 bytes and UTF-16 offsets, a `.exe` in every hub build mode, and the binary in CI and integration tests. User decision, proposal L6.
- **Spelling and grammar are LanguageTool's** (L17): adopt a maintained tool instead of a dictionary and hand-written rules. The nspell and cspell comparison and the embedded RLA-ES dictionary are retired with the layers they served.
- **Curated function words, not `stopwords-iso`.** Its Spanish list (732 words) includes content words such as «actualmente», «anterior» and «aproximadamente», whose repetition the echo check must report.
- **Findings never overlap.** The hub's placement drops a suggestion that shares characters with an earlier one. Resolving the overlap here keeps the result deterministic and keeps the count of dropped suggestions meaningful.

## Custom code and why

| Code | Why no existing tool |
|---|---|
| `tokenize/` | Needs UTF-16 offsets into the original (non-normalized) text, plus paragraph and sentence indices for the other layers. General tokenizers return normalized tokens or byte offsets. About 50 lines. |
| `style/` echo window | `retext-repeated-words` and textlint's `no-repetition` find adjacent duplicates only. word-smith's radar runs inside Obsidian and its parameters are not published. About 40 lines over snowball-stemmers. |
| `cli/` | `node:util` `parseArgs` parses the arguments; ours is the output format and the exit codes. |
| `memo/` | A cache that clears itself at a size limit, about 10 lines, used by the stemmer. `lru-cache` would add a dependency for an eviction order these caches do not need: every entry can be computed again with the same result. |
