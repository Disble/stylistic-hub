# Design

## Pipeline

```
text ─► tokenize (UTF-16 offsets, paragraph, sentence)
          ├─► lexical  (layer 1: dictionary)          ─┐
          ├─► context  (layer 2: rules over neighbours) ├─► remove overlaps (lexical > context > style) ─► sort ─► Finding[]
          └─► style    (layer 3: echoes, duplicates…)  ─┘
```

`createLinter(options)` builds the three layers once; `lint(text)` runs them. Loading the dictionary costs about 0.7 s and 75 MB, so a long-lived process loads it once (`loadSpanishDictionary()`) and passes it as `engine` to every linter.

## Layer 1 — lexical

- nspell (a Hunspell implementation in JavaScript) with RLA-ES 2.9 es_EC. It agrees with a Hunspell reference (spylls) on every probe we tried. Its misses are the dictionary's own gaps (docs/measurements.md).
- Verdicts and suggestions are cached per written form, so a novel pays the engine once per distinct word. The cache is cleared above 200,000 forms, to keep a long-lived process bounded.
- **Accent-only replacement.** Hunspell often ranks a worse candidate first ("despues" → "despees", "nadien" → "naden"). A `replacement` is given only when exactly one suggestion differs from the word by diacritics alone (accents, diaeresis, the tilde of ñ). Otherwise the finding lists `suggestions` and is a comment.
- **Names.** An unknown capitalized word that does not start a sentence is `SPELL_UNKNOWN_NAME`: severity low, a comment. With `names: 'skip'` such words are ignored.
- **Acronyms.** Unknown all-caps words of at most `maxAcronymLength` letters (default 5) are skipped.
- **The writer's words.** `userWords` are compared in NFC lower case. The hub fills them from the writer's word list, which grows when the writer rejects a `SPELL_UNKNOWN` suggestion.

## Layer 2 — context

Rules over neighbouring words, for words that exist but are wrong where they stand. Each rule is a `ContextRule` in `CONTEXT_RULES` with a stable id. Words must be separated by spaces only: no punctuation and no line break.

| Rule | Fires on | Fix | Kind |
|---|---|---|---|
| `ES_HABER_A_VER` | *haber si* at a clause start or after *vamos/voy/vas/vais*; *a haber si* in the same places | *a ver* / *ver* | replacement |
| `ES_HECHO_AUX` | any form of *haber* + *echo* | *hecho* | replacement |
| `ES_POR_AHI` | *por hay*, unless *hay que* follows | *ahí* | replacement |
| `ES_INTERROGATIVE_ACCENT` | *que, como, donde…* right after ¿ or ¡; *¿por que*; *¿porque* | the accented form | comment: «¿Que te vas?» can be right |
| `ES_DEQUEISMO` | a thinking or saying verb + *de que* | *que* | replacement |
| `ES_QUEISMO_DARSE_CUENTA` | a form of *dar* + *cuenta que* | *de que* | replacement |
| `ES_QUEISMO_A_PESAR` | *a pesar que* | *de que* | replacement |
| `ES_QUEISMO_SEGURO` | *estar seguro que* | *de que* | comment: the norm recommends it |
| `ES_QUEISMO_ACORDARSE` | *me/te/nos/os* + *acordarse que* | *de que* | comment; *se* is left out because «se acordó que…» is also the impersonal *acordar* |
| `ES_JAMAS` | *jamas* | *jamás* | replacement; *jamas* is a real form of *jamar* |

The `ref` values (`dpd:…`) name the DPD entry each rule comes from. **None has been checked against the DPD yet**: verify each one before showing it to writers.

## Layer 3 — style

- **`STYLE_ECHO`** (word-smith's "Repeticiones"):
  - Words are compared by their Snowball Spanish stem, so «silencio» and «silencioso» match.
  - Skipped: function words (a curated list), words shorter than `echoMinLength` (5) and the `neverMark` list.
  - A finding is raised when the same stem reappears within `echoWindow` (30) content words in the same paragraph.
  - `related` points at the earlier word.
  - Comment, severity low.
- **`STYLE_DUPLICATE`** (word-smith's "Palabras duplicadas"): the same word twice with only spaces between. «No, no» is not a duplicate. The replacement is the word once, and the severity is high.
- **`STYLE_CACOPHONY`:** two -mente adverbs, or two -ción or -miento words, within 6 words in the same sentence.
  - A -mente word counts as an adverb only if what precedes *-mente* is itself a known word of at least 3 letters («rápida-mente»), which excludes verbs such as «lamente» or «alimente».
  - Comment, severity low.

## word-smith's categories (user's list, proposal L8)

| word-smith | Here |
|---|---|
| Repeticiones | `STYLE_ECHO` (done) |
| Palabras duplicadas | `STYLE_DUPLICATE` (done) |
| Errores frecuentes | Layer 2 (10 rules done, about 30 planned) |
| Clichés | T8: phrase lists matched by stem (to do) |
| Muletillas | T8: the same mechanism as clichés (to do) |
| Diálogo | Open decision D5: Spanish dialogue punctuation with the raya |
| Voz pasiva, Pronombres ambiguos | Left to the model in the hub |
| Ritmo de las frases | Not here: a measure across many sentences, not an error with one place in the text |

## Decisions and their reasons

- **TypeScript, not Go.** The hub calls the library in-process. A Go binary would need a supervised child process on Windows, a conversion between UTF-8 bytes and UTF-16 offsets, a `.exe` in every hub build mode, and the binary in CI and integration tests. Checking words is not the bottleneck: a whole novel takes about 2 s next to roughly 100 model calls. User decision, proposal L6.
- **nspell over cspell-lib.** Both got the same 43 of 49 probes. cspell needs a configuration file, loads English dictionaries by default and has many more dependencies.
- **The dictionary is embedded, not read from disk.** The hub bundles its backend with Vite `noExternal`, so a file next to a module is gone at run time (proposal L5). `dictionary-es-ec` from npm reads its files with `import.meta.url` and is from 2023; we use the LibreOffice 2.9 files.
- **Curated function words, not `stopwords-iso`.** Its Spanish list (732 words) includes content words such as «actualmente», «anterior» and «aproximadamente», whose repetition the echo check must report.
- **Findings never overlap.** The hub's placement drops a suggestion that shares characters with an earlier one. Resolving the overlap here, with a fixed priority, keeps the result deterministic and keeps the count of dropped suggestions meaningful.

## Custom code and why

| Code | Why no existing tool |
|---|---|
| `tokenize/` | Needs UTF-16 offsets into the original (non-normalized) text, plus paragraph and sentence indices for the other layers. General tokenizers return normalized tokens or byte offsets. About 50 lines. |
| `context/` | No maintained JavaScript tool has Spanish context rules. LanguageTool has them in Java, which the hub cannot run. |
| `style/` echo window | `retext-repeated-words` and textlint's `no-repetition` find adjacent duplicates only. word-smith's radar runs inside Obsidian and its parameters are not published. About 40 lines over snowball-stemmers. |
| Accent-only replacement | A filter of about 10 lines over nspell's suggestions. Hunspell's own ranking is wrong for the most common Spanish typo, a missing accent. |
| `cli/` | `node:util` `parseArgs` parses the arguments; ours is the output format and the exit codes. |
| `memo/` | A cache that clears itself at a size limit, about 10 lines, used three times. `lru-cache` would add a dependency for an eviction order these caches do not need: every entry can be computed again with the same result. |
