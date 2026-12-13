# Static checks: deterministic Spanish spelling and style before the model

**In progress.** Branch `feature/static-checks` from `dev`, in the worktree `../stylistic-hub-worktrees/static-checks` (the main checkout is shared with other sessions). Strategy `ask-on-risk`; tests: vitest (`bun run check`) in the hub, and the library's own suite and gold corpus. Risk: item S5 (a new step inside the analysis workflow), item S6 (an additive change to API v1 and to feedback).

## Specs

- **S1** — User, verbatim: "quiero una forma de hacer análisis estático para ortografía del español a través de terminal. Me interesa para que sea parte de un pipeline que recibe un string que esta herramienta deba devolver los errores bien localizados. Necesito que sea precisa y rápida. Lo más que se pueda para poder analizar grandes cantidades de texto. Adicional, quiero otra herramienta para corrección de estilo estática, como las que se usan en https://github.com/sadsnake1/word-smith, donde tiene un corrector de palabras repetidas". And: "El cliente principal es el hub sí o sí." The hub runs a deterministic spelling and style pass on every analysis part. The same code is usable from a terminal.
- **S2** — Where the code lives, user's choice: a workspace package of this repository, which becomes a Bun monorepo (L13). It is developed on its own but made for the hub ("independiente en su desarrollo, pero es dedicado para el hub"). It is a TypeScript library with a CLI, not Go, because of the friction between a Go binary and this backend (L6).
  - It lives at `packages/stylistic-lint/`; the hub app stays at the root.
  - The hub uses it as `"stylistic-lint": "workspace:*"` in `devDependencies`, from its TypeScript source, with no build step.
  - Nothing is published, copied or fetched from another repository (L11, L13).
  - It ships inside each `server-v*`, bundled into `entry.js`. It is not a catalog component.
- **S3** — Precision first. A finding becomes a `track-change` only when its replacement is certain. Otherwise it becomes a `comment-only` with no replacement. A rule that has not reached its precision bar on the gold corpus (S7) runs as `comment-only` or stays off. "solo" without an accent is never an error.
- **S4** — Speed. Usual inputs are 3,000, 6,000 and 12,000 characters. A whole novel (1,200,000 characters) must work too. The static pass must cost far less than the model call it precedes. It must never block the backend's event loop for long, so it runs per part, as the model does.
- **S5** — The static pass is a step of `analyzePartWorkflow`, before the model. It is deterministic, so replaying the step gives the same result. Its findings become ordinary suggestions (`anchor`, `context`, `category`, `severity`, `justification`) that `placeable()` accepts.
- **S6** — A rejected spelling suggestion adds the word to the writer's own word list, so it is not flagged again. This needs no model call.
- **S7** — Every rule is measured before it is enabled as an error. The library keeps a gold corpus of 500 to 1,000 real sentences with known errors, and its CI reports precision and recall per rule.

## Design

### The library (`stylistic-lint`)

Its own repository, TypeScript, ESM. It contains:

- **API:** `createLinter({ userWords, rules? })` returns `lint(text): Finding[]`. A `Finding` is `{ rule, layer, category, severity, start, end, text, replacement?, message, ref? }`. `start` and `end` are **UTF-16 offsets**, so they are the same indices as JavaScript's `String.prototype.slice`. `category` uses the hub's values (`ortografia`, `estilo`, …). `ref` points to the DPD entry when a rule has one.
- **CLI:** `stylistic-lint check < file.txt` writes JSON, and `--ndjson` writes one finding per line. It is built into one `.exe` with `bun build --compile` for terminal use.
- **Dictionary:** RLA-ES 2.9, `es_EC`, the `.aff` and `.dic` from the upstream release (licence MPL-1.1, one of RLA-ES's three). They are embedded in a generated module, so neither the library nor the hub reads dictionary files at run time (see L5 for why). The npm package `dictionary-es-ec` is from 2023 and is not used.
- **Layer 1, lexical:**
  - nspell checks each word against the dictionary plus `userWords`, with a cache per word form.
  - Suggestions are ranked by one rule (L3): a `replacement` is given only when exactly one suggestion differs from the word by accents alone ("despues" → "después"). Otherwise the finding has no replacement.
- **Layer 2, context:**
  - Curated rules for words that are spelled correctly but are wrong in context: *haber si* → *a ver si*, *he/ha/había echo* → *hecho*, *por hay* → *por ahí*, *el porque* → *el porqué*, *¿por que* → *¿por qué*, interrogatives after *¿*, and *jamas* at the end of a clause.
  - Queísmo and dequeísmo as fixed patterns: *pienso de que*, *me acuerdo que*, *estoy seguro que*.
  - This layer is what word-smith calls *Errores frecuentes* (L8).
  - Each rule has positive and negative test cases and a `ref`. About 30 rules to begin with.
- **Layer 3, style:**
  - **Lexical echoes:** a window in the style of word-smith. Words are normalized to NFC lower case and keyed by their Snowball Spanish stem. Stop words, words of fewer than 5 characters, very frequent words and a "never mark" list are skipped. A finding is raised when the same stem appears again within W content words in the same paragraph (W is about 30, configurable).
  - **Adjacent duplicates:** checked token by token, not with a regular expression with backreferences. "No, no" is not a duplicate.
  - **Cacophonies:** two adverbs ending in -mente, or two nouns ending in -ción or -miento, close together.
  - **Clichés and fillers (muletillas):** phrase lists in data files, matched by stem so inflected forms count (*mató dos pájaros de un tiro* matches *matar dos pájaros de un tiro*). `comment-only`, severity `low`. Each list can be turned off.
- **The CLI** runs one family of rules or both: `--only ortografia` or `--only estilo`.

### word-smith's categories

The user's list from word-smith (L8), and what this proposal does with each:

| word-smith | Here | Why |
|---|---|---|
| Repeticiones | Layer 3, echo window (T2) | The window over stems is deterministic and placeable on each repeated word. |
| Palabras duplicadas | Layer 3, adjacent duplicates (T2) | Token comparison, high precision. |
| Errores frecuentes | Layer 2, context rules and queísmo (T3) | Fixed patterns with a known correction. |
| Clichés | Layer 3, phrase list (T8) | A list matched by stem, as word-smith does in the forms the writer uses. |
| Muletillas | Layer 3, phrase list (T8) | Same mechanism as clichés, so almost free. |
| Diálogo | Not yet (D5) | Unclear what word-smith checks. Spanish dialogue punctuation with the raya is deterministic and would fit; dialogue tags or *said*-style verbs would not. |
| Voz pasiva | Left to the model | Detecting *ser* + participle by pattern gives many false positives, and a passive is not an error. |
| Pronombres ambiguos | Left to the model | Needs to know what each pronoun refers to, which a static pass cannot do with precision. |
| Ritmo de las frases | Not here | A measure over many sentences, not one error with a place in the text, so it does not fit `anchor`/`context`. |
- **Not included:** LanguageTool, which needs Java and so breaks rule 2 of the design principle (Electron, offline, one user); Harper, which supports English only; any model.

### The hub

| Piece | Where | Coverage tier |
|---|---|---|
| Port `StaticChecker` (`check(text): Finding[]`) | `src/backend/ports/static-checker/` | infrastructure |
| Adapter over `stylistic-lint`, which builds the checker once per backend process | `src/backend/adapters/stylistic-lint/` | important |
| From findings to suggestions | `src/backend/analysis/static-findings/` | core |
| Workflow step | `src/backend/analysis/analysis-workflow/` | core |
| The writer's word list (S6) | `src/backend/adapters/sqlite/` plus a feedback rule | important / core |

How it works:

1. **From offset to `anchor` and `context`.** The anchor is `part.slice(start, end)`. The context grows word by word on each side, inside the paragraph, until it appears once in the part and contains the anchor once. If the whole paragraph still repeats (a "—Sí." said several times), the finding is skipped. The model has the same limit today.
2. **The step.** `static-check` runs after `load-profile` and before `preference-guided-correction`. Its result is recorded like any other step.
3. **Merging with the model.** The static findings are listed in the model's prompt as already found, so it does not repeat them (D3). A model suggestion whose span still overlaps a static one is removed before `placeable()`. It is not counted in `dropped`, so `dropped` keeps meaning "the add-in could not place it". Static suggestions come first in the list. The merged list is the part's result: it goes to `placeable()` and, as today, to the profile update (D1).
4. **API v1, additive only.** A suggestion gains an optional `rule` (for example `SPELL_UNKNOWN`, `ES_HABER_A_VER`, `STYLE_ECHO`). Model suggestions have none. The add-in may ignore it.
5. **Feedback (S6).** A `reject` on a `SPELL_UNKNOWN` suggestion adds its anchor to the writer's word list. This uses a new table created by an expand migration, so `minReaderSchema` is unchanged. There is no model call. The adapter rebuilds the checker's `userWords` when the list changes.

### Custom code and why

To be added to the custom-code table in `docs/architecture.md` once built.

| Code | Why no existing tool |
|---|---|
| `stylistic-lint`'s context rules | No maintained JavaScript tool has Spanish context rules. LanguageTool has them in Java, which this stack does not run (rule 2). These rules are domain ("suggestion rules"). |
| `stylistic-lint`'s echo window | `retext-repeated-words` and textlint's `no-repetition` find adjacent duplicates only. word-smith's radar runs only inside Obsidian and its parameters are not documented. The window is about 40 lines over an adopted stemmer. |
| Ranking suggestions by accents | nspell gives the same order as Hunspell, which puts "despees" before "después" (L3). One filter of about 5 lines. |
| `static-findings/` (offset to `anchor`/`context`) | It depends on the add-in's own placement rules (`placement.ts`), which no tool knows. About 30 lines. |

Adopted tools:
- nspell (MIT, pure JavaScript, matches Hunspell, L2);
- RLA-ES 2.9 (MPL-1.1);
- snowball-stemmers (ISC).

nspell and snowball-stemmers have had no release since 2022. Both are small, finished libraries with a fixed API. The library's interface hides them, so replacing one touches only `stylistic-lint`.

## Tasks

| ID | Specs | What | Status |
| --- | --- | --- | --- |
| T1 | S1–S3, S7 | Library repo: API, Layer 1 (nspell + RLA-ES 2.9 embedded + `userWords` + accent ranking), CLI, the gold corpus skeleton and its precision report | done (L12) |
| T2 | S1, S3 | Layer 3: echo window, adjacent duplicates, cacophonies, "never mark" | done (L12) |
| T3 | S3, S7 | Layer 2: the first ~30 context rules, each with test cases and its measured precision | 10 rules (L12); the rest after the real gold corpus (L14) |
| T4a | S2 | Hub: workspace wiring (the checklist in `packages/stylistic-lint/docs/hub-contract.md`: `workspaces`, `devDependencies`, no Vite externals, typecheck, ESLint, vitest, fallow, a coverage tier, CI running the package's `check`) | done, inline: `5bc58ea` (release install), `622ea37` (workspace) (L14) |
| T4b | S2, S5 | Hub: port, adapter, `static-findings/` with the context-growing rule, tests over real parts | proposed |
| T5 | S4, S5 | Hub: the `static-check` step, the static findings in the model's prompt (D3), the model's scope narrowed to what the static pass cannot do (D6), merging with the model, the merged list as the part's result for placement and the profile (D1), the optional `estilo` limit, off by default (D2) | proposed |
| T6 | S6 | Hub: optional `rule` in API v1, the word list table and migration, `reject` → word list | proposed |
| T8 | S1, S3 | Layer 3: cliché and filler lists as data files, matching by stem, each list switchable. The lists themselves are adopted where a licence allows (word-smith's Spanish pack, L8) | proposed |
| T7 | all | Independent verifier: precision on the gold corpus, a 1.2M-character analysis end to end, Word with thousands of track changes and comments (D2), replay of the step | proposed |

## Decisions

- **D1 — The profile.** The `static-check` step writes nothing to the profile and has no path of its own to it. Its findings are an input to the model's correction step. The part's result, the model's suggestions merged with the static ones, is what the profile update receives through `ProfileInput.suggestions`, as today. So static findings shape the profile indirectly: the profile agent can conclude, for example, that the writer has a cacophony problem (L9).
- **D2 — Limits for long texts.** Nothing is hidden by default: every finding, of every category, reaches the writer. A per-part limit for `estilo` findings exists as an option, off by default (L7). Whether Word stays usable with thousands of track changes and comments is measured in T7. That is a risk to measure, not a reason to hide findings.
- **D3 — Telling the model what was already found.** Yes: the static findings go into the model's prompt, so it spends no time or tokens on them, and the merge in Design step 3 removes overlaps that are left. This is hub work (T5), not part of `stylistic-lint` (L7).
- **D4 — Name.** `stylistic-lint` (L7).
- **D6 — The model's scope.** The model stops correcting what the static pass covers and works on style that static analysis cannot do well (L9). It still keeps the spelling a dictionary cannot see and no layer-2 rule covers: diacritic accents (*el/él*, *tu/tú*, *mas/más*, *aun/aún*) and other correctly spelled words that are wrong in context. Layer 2 starts with about 30 patterns, not all of them. The model may also veto a static finding (L10). How:
  - Each static finding reaches the prompt with a short id (`s1`, `s2`, …).
  - The structured output gains `vetoedStatic: [{ id, reason }]`. A finding that is not listed is kept, so a model that ignores the field changes nothing.
  - The hub records every veto with its `rule` and reason, and counts the vetoes on the chunk beside `dropped`. These records stay on this computer. They show which rules the model overrules most, which is the input for fixing those rules and for the gold corpus (S7).
  - When the part's model call fails for good, its static findings are still saved, because they do not depend on the model.
- **D5 — Dialogue.** Open: should `stylistic-lint` check Spanish dialogue punctuation (the raya, *—dijo—*, the period after the tag)? It is deterministic and useful in fiction, but it is not on the user's word-smith list as an active check.

## Log

- **L1** (2026-12-12, research report "Ortografía y estilo del español por terminal"): the spelling engine matters less than the dictionary. Every Hunspell-family engine reads RLA-ES. A dictionary cannot see real-word errors (*el/él*, *haber/a ver*, *echo/hecho*), so a context layer is needed. LanguageTool is the only free tool with Spanish context rules: Java, hundreds of milliseconds per request, gigabytes with n-grams, and no active Spanish maintainer according to its forum. word-smith's radar marks uncommon words repeated close together; its exact parameters are not public.
- **L2** (spike, Node 22, same probe list of 49 words: clitics, conjugations, diminutives, accents, real typos):
  - **Accuracy.** nspell 2.1.5 with `dictionary-es` got 43/49, and cspell-lib 10.7.0 with `@cspell/dict-es-es` also got 43/49 (it needs a config file, and it loads English dictionaries by default). A Hunspell-faithful reference (spylls) gave the same answers on the same dictionary, so the misses come from the dictionary, not the engine:
    - valid words it rejects: *cómpraselo*, *vámonos*, *pónganselo*, *cafecito*, and *chévere* (only in the generic `es`);
    - *jamas*, accepted because it is a real form of *jamar*.
    - With `es_EC` the reference gives 44/49.
  - **nspell's speed and memory:**
    - loads in 0.65–0.77 s, about 75 MB of heap;
    - checks about 1.4 million distinct word forms per second when none repeats;
    - suggestions take about 3.3 ms per misspelled word.
- **L3** (spike): nspell's first suggestion is often wrong for accent errors: "despues" → "despees", "nadien" → "naden". Keeping a suggestion only when exactly one candidate differs by accents alone gave "despues" → "después", and left "nadien" as a comment.
- **L4** (spike, synthetic novel with words drawn from the dictionary by frequency):
  - **Input:** 1,200,370 characters in 104 parts of up to 12,000 characters, cut by the same rule as `splitIntoParts`, with 21,611 distinct word forms.
  - **Time:** dictionary load 663 ms once; the whole text in 3.6 s of CPU, about 35 ms per part on average, the slowest part 82 ms. Heap 81 MB.
  - **Placement:** on natural prose, 100% of the findings passed `placeable()`'s rules.
  - **Conclusion:** speed is not the problem with a novel; volume might be. A random text gave about 22,000 findings. Whether Word stays usable with that many track changes is measured in T7 (D2).
- **L5** (hub source): `vite.server.config.ts` bundles the backend with `noExternal: true`. `dictionary-es-ec` reads `index.aff` with `new URL(…, import.meta.url)`, which points at `out/server/` once bundled and fails. So the dictionary is embedded as a module (Design, the library).
- **L6** (user's decision, after comparing with Go): "El cliente principal es el hub sí o sí. […] sí me convences. Sobre todo por la fricción entre combinar Go con TypeScript."
  - **Friction with a Go binary:**
    - a child process of the backend's `utilityProcess` that must be supervised and killed with it on Windows (a Job Object, or detecting that stdin closed);
    - UTF-8 byte or rune offsets against the hub's UTF-16 indices;
    - the `.exe` in `bun run dev`, the built-in backend and the `server-v*` zip;
    - the binary needed in the integration tests and in CI;
    - Windows Defender's view of an unsigned `.exe` launched by another app.
  - **Speed:** Go might check words 1.5 to 3 times faster. That is about 1 s saved on a whole novel, next to 104 model calls. go-hunspell itself was not measured (it requires Go 1.27.1).
- **L7** (2026-12-12, user's decisions):
  - D2, verbatim: "si tú haces corrección de estilo y ocultas los errores ortográficos que encuentras, le estás haciendo más un mal que un bien al escritor. […] creo que esa opción debería existir, pero creo que no deberíamos usarla."
  - D1, verbatim: "la ortografía no alimenta nada. Simplemente va a ser el input para la siguiente step del workflow."
  - D3, verbatim: "Pasárselo al modelo para que no gaste tiempo ni procesamiento en cosas que ya sabe. Pero claro, esto no sería parte de la construcción de este proyecto nuevo".
  - D4, verbatim: "el nombre del repo stylistic-lint, me gusta."
- **L8** (2026-12-12, user):
  - On D1, verbatim: "todo lo que sea el análisis estático no alimenta nunca el perfil". The reason given ("el perfil lo escribe una IA después de haber procesado todo el texto") does not stop it technically: the profile update takes every part's suggestions, so T5 must filter static ones out on purpose.
  - The user shared word-smith's category list: Muletillas, Voz pasiva, Pronombres ambiguos, Repeticiones, Errores frecuentes, Palabras duplicadas, Clichés, Diálogo, Ritmo de las frases. The four shown as active were Repeticiones, Errores frecuentes, Palabras duplicadas and Clichés. Verbatim: "no las vamos a hacer todas, no nos sirven todas, pero pues las que encajen con lo que acabas de proponer un poco, podríamos utilizarlos también." Mapped in Design, "word-smith's categories".
  - word-smith's Spanish pack (`ws-lang-es.md`, a release asset) has about 200 clichés. The repository is MIT; the pack's own licence has not been checked yet, and T8 must check it before reusing the list.
- **L9** (2026-12-12, user, correcting L8's reading of D1), verbatim: "desde el paso en el que nosotros hacemos no va directo hacia el perfil nada […] todo lo que vamos a hacer aquí sí que va a influir al perfil. ¿Por qué? Porque esto va a ser el input del siguiente step del workflow. En el siguiente step todo esto lo va a recibir una IA y lo va a procesar junto con sus propias sugerencias. La IA ya no va a procesar ortografía, va a procesar estilo. Específicamente el tipo de estilo que nosotros no podemos hacer bien a través de análisis estático. […] No va a haber un output directo desde nuestro step hacia el perfil del usuario." D1 and D6 follow this; the filter L8 called for is withdrawn.
- **L10** (2026-12-12, user, on D6), verbatim: "sí tiene que tener la capacidad de decidir sobre lo determinístico. Yo creo que si lo determinístico está bien hecho, la IA pocas razones va a tener para quitarlo." Reason given: false positives exist on both the deterministic side and the model's side.
- **L11** (2026-12-13, user, on how the hub gets the library), verbatim: "Espero que tu idea no haya sido desplegarlo en NPM, porque sabes que eso es un incordio". Vendoring follows the add-in's precedent (`addin:bundle`, `docs/addin-contract.md`). One difference: `resources/addin/` is gitignored because CI never needs the add-in, but CI typechecks, tests and builds the server, which imports the library, so `vendor/stylistic-lint/` is committed and CI needs no access to the private repository.
- **L12** (2026-12-13): `stylistic-lint` 0.1.0 foundations delivered as a zip, to live at `D:\dev\eln\stylistic\stylistic-lint`. Done: T1, T2, and the first 10 rules of T3. Checks pass: 51 tests and a 29-case seed corpus. In Node, a 1,200,423-character manuscript in 104 parts is linted in 1.9 s after a 0.7 s dictionary load. Open on the library side: a real gold corpus, the rest of T3, T8, D5, the licence.
- **L13** (2026-12-13, user): vendoring (L11) rejected, verbatim: "tu alternativa a desplegarlo en NPM para mí no puede ser eh, enlazarlo desde un local. Eso da muchos problemas." Options left were a git dependency on a separate repository (a token in CI for a private repository, plus a committed `dist/`) or a monorepo. User's choice, verbatim: "creo que lo mejor es hacer un monorepo a estas alturas […] tenemos el hub y tenemos muchas subdependencias por debajo". The add-in may join later; that is a separate decision.
  - **No monorepo manager.** Bun workspaces are enough for two packages: no Turborepo or Nx. A task runner with caching pays off only with several packages whose builds depend on each other and a slow CI. Reconsider then, Turborepo first (the lightest).
  - **Verified in a simulated monorepo:** a workspace symlink, `tsc` with this repository's `tsconfig.node.json` options, and Vite with the server's settings (`ssr`, `noExternal: true`) gave a 1.7 MB `entry.js` that ran from another folder and found the expected errors.
  - **One fix that came out of it:** the hub's typecheck could not see the package's declaration for `snowball-stemmers`; a `/// <reference>` in `style.ts` fixed it.
  - **L12 is superseded:** the package goes to `packages/stylistic-lint/`, not to a sibling folder.
- **L14** (2026-12-13, user, new session), verbatim: "Conectar el workspace (es la primera parte de T4, en la raíz). […] Terminas cuando pasen `bun run check` en la raíz y `bun run --filter stylistic-lint check`, y cuando `bun run build:server` genere el entry.js con la librería incluida. No hagas todavía el port, el adapter ni el paso del workflow." Then the gold corpus from the user's real chapters ("Pídeme capítulos reales míos; no inventes frases"), then the rest of T3.
  - **Done (T4a), inline:** the checklist, plus what it missed (`packages/stylistic-lint/docs/hub-contract.md`, "What the wiring needed beyond the checklist"):
    - Bun defaults to isolated installs once there are workspaces, which neither the server zip nor electron-builder can pack. Root `bunfig.toml`: `linker = "hoisted"`.
    - `build:server`'s frozen production install refused the lockfile without the workspace on disk. It now copies the workspace manifests and installs with `--filter stylistic-hub`. Production tree identical to the base, two levels deep.
    - The package now follows the hub's dharness rules (strict colocation, JSDoc), fallow (dead code, a clone group, complexity) and the coverage tier core (CLI important, dictionary infrastructure). Behaviour unchanged except a `suggestions` fix now keeps the word's capital, like the `replacement` always did. `between` (unused) was removed; `memoize` replaces three copies of the bounded cache.
  - **Checks:**
    - root `bun run check` passes: 136 test files, 1402 tests, coverage tiers;
    - `bun run --filter stylistic-lint check` passes: 58 tests, seed corpus 29/29;
    - `dharness check` passes, with four diff-risk warnings for the new fallow ignores, each with its reason in `.fallowrc.json`;
    - `bun run build:server` passes.
  - **Not met as worded:** `entry.js` does not contain the library yet, because nothing in the backend imports it until the T4b adapter. Proof instead: a throwaway entry built with the server's Vite settings gave a 1.7 MB bundle that ran from a folder with no `node_modules` and found `haber`→`a ver`, `despues`→`después` and `echo`→`hecho`.
  - **Commits:** `5bc58ea` fix(release), `622ea37` feat(stylistic-lint).
  - **Verification:**
    - Independent verifier (item 5): no blockers. Fresh install is hoisted with `bun.lock` unchanged; `build:server` production tree is identical to the base on `5bc58ea` and on `622ea37`. Not run: `bun run dist`, Bun 1.4.1 (CI's version).
    - Native review of `5bc58ea` (lenses risk and reliability; user granted): approved and acknowledged, lineage `review-a257d76d785bea65`.
    - `622ea37` cannot be reviewed natively: the 900 KB embedded dictionary exceeds the reviewer's context budget.
  - **Follow-ups (non-blocking review findings, plus the verifier's probes):**
    - R3-001: `build-server.ts` assumes workspaces live directly under `packages/` instead of reading the root `workspaces` globs.
    - R3-002: nothing rejects a workspace listed under production `dependencies`, whose stub manifest would be linked into the zip.
    - R3-003: no test pins the copied files, the `--filter` install or a symlink-free `out/server/node_modules`.
  - **Next:** the real gold corpus (S7), from the user's chapters.
