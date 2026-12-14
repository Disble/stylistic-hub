# Static checks: LanguageTool's Spanish checks before the model

**In progress.** Branch `feature/static-checks` from `dev`, in the worktree `../stylistic-hub-worktrees/static-checks` (the main checkout is shared with other sessions). Strategy `ask-on-risk`; tests: vitest (`bun run check`) in the hub, and the library's own suite and gold corpus. Risk: item S5 (a new step inside the analysis workflow), item S6 (an additive change to API v1 and to feedback).

## Specs

- **S1** — User, verbatim: "quiero una forma de hacer análisis estático para ortografía del español a través de terminal. Me interesa para que sea parte de un pipeline que recibe un string que esta herramienta deba devolver los errores bien localizados. Necesito que sea precisa y rápida. Lo más que se pueda para poder analizar grandes cantidades de texto. Adicional, quiero otra herramienta para corrección de estilo estática, como las que se usan en https://github.com/sadsnake1/word-smith, donde tiene un corrector de palabras repetidas". And: "El cliente principal es el hub sí o sí." The hub runs a deterministic spelling and style pass on every analysis part. The same code is usable from a terminal.
- **S2** — Where the code lives, user's choice: a workspace package of this repository, which becomes a Bun monorepo (L13). It is developed on its own but made for the hub ("independiente en su desarrollo, pero es dedicado para el hub"). It is a TypeScript library with a CLI, not Go, because of the friction between a Go binary and this backend (L6).
  - It lives at `packages/stylistic-lint/`; the hub app stays at the root.
  - The hub uses it as `"stylistic-lint": "workspace:*"` in `devDependencies`, from its TypeScript source, with no build step.
  - Nothing is published, copied or fetched from another repository (L11, L13).
  - It ships inside each `server-v*`, bundled into `entry.js`. It is not a catalog component.
- **S2b** — Superseded in part by L17: the checks come from LanguageTool, not from rules written here. What stays of `stylistic-lint` (the gold corpus, perhaps echoes and cacophonies) is decided in T11.
- **S3** — Precision first (rewritten after L16–L17). Only LanguageTool rules on an allowlist reach the model; a rule joins the allowlist after it is measured on the gold corpus (S7). A rule that is not precise is left out, not demoted to a comment (L16). "solo" without an accent is never an error.
- **S4** — Speed. Usual inputs are 3,000, 6,000 and 12,000 characters. A whole novel (1,200,000 characters) must work too. The static pass must cost far less than the model call it precedes. It must never block the backend's event loop for long, so it runs per part, as the model does.
- **S5** — The static pass is a step of `analyzePartWorkflow`, before the model. Its result is recorded, so replaying the step gives the same result. Its findings are only the model's input, listed in the prompt; the model decides what reaches the writer, and no static finding reaches Word or the profile on its own (L16).
- **S6** — Decided (L24): unknown words reach the model **filtered**. Only LanguageTool speller matches (`MORFOLOGIK_RULE_ES`) on a lowercase word that occurs once among the part's speller matches pass; the model discards inventions. Measured on the novel per 12k part: 89 alerts in 107 parts. The writer's word list below is deferred. Previously: a rejected spelling suggestion adds the word to the writer's own word list, so it is not flagged again. This needs no model call.
- **S7** — Every rule is measured before it is enabled. The gold corpus of 575 real cases from the writer's novel (L15) reports precision per LanguageTool rule.
- **S8** — No Java on the writer's computer (L17), verbatim: "Recuerda que yo no tengo llave en esta computadora. Y esa va a ser la experiencia para el 99.8% de los usuarios". LanguageTool runs on a Java runtime the hub brings along, and nothing is installed on the system. It is not optional (L18): "Para mí mejor que no sea opcional." The hub downloads it by itself on first start, the way it downloads the voice model: pinned URLs, size and sha256 checked, a staging folder renamed into place. It is not a catalog component and does not enlarge the installer (L18).
- **S10** — Step 1 hands the model a new kind of item, a step-1 finding with an id (`s1`, `s2`, …) and its exact place (L19, L20). It does not add to a final list. For each finding the model does one of three things:
  - **merges** it with others in the same sentence into one suggestion and names the ids it covers;
  - **passes it through** as is, returning only its id. The hub then builds the suggestion from the finding's own place and LanguageTool's replacement;
  - **discards** it with a reason.

  Safety net: a finding whose text overlaps a model suggestion is treated as merged, so nothing reaches Word twice. User (L20): "sí, exactamente. Esa es mi idea. Que se pueda fusionarlo, lo dejarlo pasar tal cual."
- **S11** — Echoes and cacophonies stay, and there is no personal word list. Quick checks (workflow-canvas S3/T7) has three switches, as the approved mockup does (L31). The user, verbatim: "Yo preferiría que haya los tres interruptores." The switches: `spelling`, which is LanguageTool, on by default; `styleHabits`, which is the echoes and cacophonies, on by default; and `overusedPhrases`, which is `STYLE_CLICHE`, off by default (T8, L32). There is no long-sentence check (L32). User (L20), verbatim: "No, no es necesario una lista personal de palabras vigiladas… ellos no te obligan a tener palabras vigiladas a ti." The detection follows word-smith's approach: a window of words, a minimum length and a stop list, nothing to configure. The filters stay as they are: the tuning for «pero», «aunque» and «solo» was the parent's idea, not the user's, and was cut (L30).
- **S9** — The safety net. While LanguageTool is downloading, or when it fails, the analysis runs without it, as it does today. That is a fault to show and repair, not a setting.

## Design

### The library (`stylistic-lint`)

Its own repository, TypeScript, ESM. It contains:

- **API:** `createLinter({ userWords, rules? })` returns `lint(text): Finding[]`. A `Finding` is `{ rule, layer, category, severity, start, end, text, replacement?, message, ref? }`. `start` and `end` are **UTF-16 offsets**, so they are the same indices as JavaScript's `String.prototype.slice`. `category` uses the hub's values (`ortografia`, `estilo`, …). `ref` points to the DPD entry when a rule has one.
- **CLI:** `stylistic-lint check < file.txt` writes JSON, and `--ndjson` writes one finding per line. It is built into one `.exe` with `bun build --compile` for terminal use.
- **Dictionary:** RLA-ES 2.9, `es_EC`, the `.aff` and `.dic` from the upstream release (licence MPL-1.1, one of RLA-ES's three). They are embedded in a generated module, so neither the library nor the hub reads dictionary files at run time (see L5 for why). The npm package `dictionary-es-ec` is from 2023 and is not used.
- **Layer 1, lexical:**
  - nspell checks each word against the dictionary plus `userWords`, with a cache per word form.
  - Unknown words carry nspell's suggestions and no `replacement`. The accent-only replacement of L3 was removed after the gold corpus (L15, L16).
- **Layer 2, context:**
  - Curated rules for words that are spelled correctly but are wrong in context: *haber si* → *a ver si*, *he/ha/había echo* → *hecho*, *por hay* → *por ahí*, *el porque* → *el porqué*, *¿por que* → *¿por qué*, interrogatives after *¿*, and *jamas* at the end of a clause.
  - Queísmo and dequeísmo as fixed patterns: *pienso de que*, *me acuerdo que*, *estoy seguro que*.
  - This layer is what word-smith calls *Errores frecuentes* (L8).
  - Each rule has positive and negative test cases and a `ref`. About 30 rules to begin with.
- **Layer 3, style:**
  - **Lexical echoes:** a window in the style of word-smith. Words are normalized to NFC lower case and keyed by their Snowball Spanish stem. Stop words, words of fewer than 5 characters, very frequent words and a "never mark" list are skipped. A finding is raised when the same stem appears again within W content words in the same paragraph (W is about 30, configurable).
  - **Adjacent duplicates:** removed (L16). «¿Que qué?» is a legitimate repetition, and the model handles real doubled words.
  - **Cacophonies:** two adverbs ending in -mente, or two nouns ending in -ción or -miento, close together.
  - **Clichés and fillers (muletillas):** phrase lists in data files, matched by stem so inflected forms count (*mató dos pájaros de un tiro* matches *matar dos pájaros de un tiro*). `comment-only`, severity `low`. Each list can be turned off.
- **The CLI** runs one family of rules or both: `--only ortografia` or `--only estilo`.

### word-smith's categories

The user's list from word-smith (L8), and what this proposal does with each:

| word-smith | Here | Why |
|---|---|---|
| Repeticiones | Layer 3, echo window (T2) | The window over stems is deterministic and placeable on each repeated word. |
| Palabras duplicadas | Left to the model (L16) | Built in T2, removed after the gold corpus: it broke «¿Que qué?». |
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
3. **No merge (L16).** The static findings are the model's input only: they are listed in its prompt (D3, D6). The model decides what reaches the writer, and its suggestions are the part's result, as today: they go to `placeable()` and to the profile update (D1). No static finding goes to Word or to the profile on its own. Steps 1, 4 and 5 were written for static suggestions reaching Word and are to be revisited in T4b/T5.
4. **API v1, additive only.** A suggestion gains an optional `rule` (for example `SPELL_UNKNOWN`, `ES_HABER_A_VER`, `STYLE_ECHO`). Model suggestions have none. The add-in may ignore it.
5. **Feedback (S6).** A `reject` on a `SPELL_UNKNOWN` suggestion adds its anchor to the writer's word list. This uses a new table created by an expand migration, so `minReaderSchema` is unchanged. There is no model call. The adapter rebuilds the checker's `userWords` when the list changes.

### Custom code and why

To be added to the custom-code table in `docs/architecture.md` once built.

| Code | Why no existing tool |
|---|---|
| `stylistic-lint`'s context rules | No maintained JavaScript tool has Spanish context rules. LanguageTool has them in Java, which this stack does not run (rule 2). These rules are domain ("suggestion rules"). |
| `stylistic-lint`'s echo window | `retext-repeated-words` and textlint's `no-repetition` find adjacent duplicates only. word-smith's radar runs only inside Obsidian and its parameters are not documented. The window is about 40 lines over an adopted stemmer. |
| `static-findings/` (offset to `anchor`/`context`) | It depends on the add-in's own placement rules (`placement.ts`), which no tool knows. About 30 lines. |

Adopted tools:
- nspell (MIT, pure JavaScript, matches Hunspell, L2);
- RLA-ES 2.9 (MPL-1.1);
- snowball-stemmers (ISC).

nspell and snowball-stemmers have had no release since 2022. Both are small, finished libraries with a fixed API. The library's interface hides them, so replacing one touches only `stylistic-lint`.

## Tasks

| ID | Specs | What | Status |
| --- | --- | --- | --- |
| T1 | S1–S3, S7 | Library repo: API, Layer 1 (nspell + RLA-ES 2.9 embedded + `userWords` + accent ranking), CLI, the gold corpus skeleton and its precision report | done (L12); layers 1–2 retired by T13 (L17) |
| T2 | S1, S3 | Layer 3: echo window, adjacent duplicates, cacophonies, "never mark" | done (L12) |
| T3 | S3, S7 | Layer 2: context rules | dropped: LanguageTool has them (L17) |
| T4a | S2 | Hub: workspace wiring (see `packages/stylistic-lint/docs/hub-contract.md`) | done, inline: `5bc58ea`, `622ea37` (L14) |
| T13 | S2b, S7, S11 | `stylistic-lint` keeps echoes, cacophonies and the gold corpus. Its dictionary, context rules, nspell and RLA-ES go. The echo filters are tuned per S11. The corpus runner measures LanguageTool rules and goes green | delegated (context backstop), parent fixed names in echoes and coverage; done (L21) |
| T9 | S8 | Main process: the LanguageTool download. A pinned manifest (Temurin JRE 21 zip, LanguageTool 6.6 zip, their sizes and sha256) reuses the voice model's downloader and the update engine's strict extraction, extracting only the Spanish entries (L18). It starts by itself on first launch, and its status shows in the hub | delegated (context backstop); done: `ca29c71`, `a339e5e`; status UI moves to T10 (L22) |
| T10 | S8, S9 | Main process: `java.exe` under the existing supervisor, on 127.0.0.1, started on demand and stopped when idle. Its address goes to the backend | delegated (context backstop); done: `2a59170`, `ea1197d` (L23, L26). No status UI (L29) |
| T11 | S3, S5, S9, S11 | Backend: a `StaticChecker` port, a LanguageTool HTTP adapter with the rule allowlist, echoes from `stylistic-lint`, and the `static-check` step. Rule groups go to Quick checks (workflow-canvas T7) | delegated (context backstop; parallel with the L25 measurement); done: `473c77b` (L27). The group switch is waiting on workflow-canvas T7 |
| T12 | S10 | Backend: step-1 findings with ids in the prompt. Output gains `covers`, pass-through ids and discards. The hub builds pass-through suggestions, applies the overlap safety net and records discards | delegated (context backstop); done: `fae30a1` (L28) |
| T14 | S4 | Benchmark: the model on the same parts of the novel, with and without step 1, counting errors found and tokens | dropped by the anti-overengineering gate (L30) |
| T7 | all | Independent verifier: corpus precision, a 1.2M-character analysis end to end, step replay, LanguageTool absent or failing | done, parent inline (L30) |
| T4b, T5, T6, T8 | — | Superseded by T9–T12 (L17–L20). Clichés and fillers (T8) are revisited after T14 | superseded |

## Decisions

- **D1 — The profile.** The `static-check` step writes nothing to the profile and has no path of its own to it. Its findings are only an input to the model's correction step (L16). The part's result, the model's suggestions, is what the profile update receives through `ProfileInput.suggestions`, as today. So static findings shape the profile only through what the model makes of them (L9, L16).
- **D2 — Limits for long texts.** Nothing is hidden by default: every finding, of every category, reaches the writer. A per-part limit for `estilo` findings exists as an option, off by default (L7). Whether Word stays usable with thousands of track changes and comments is measured in T7. That is a risk to measure, not a reason to hide findings.
- **D3 — Telling the model what was already found.** Yes: the static findings go into the model's prompt, so it spends no time or tokens finding them again. There is no merge afterwards (L16). This is hub work (T5), not part of `stylistic-lint` (L7).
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
- **L15** (2026-12-13). Step 2, the gold corpus. User, verbatim: "D:\dev\eln\stylistic\stylistic-addon\.ignore\docxs" and "D:\dev\eln\stylistic\stylistic-addon\.ignore\bugs-logs".
  - **Source:** the writer's novel. There are 16 dated copies of the whole manuscript (2026-04-19 to 05-03) and 10 copies of its first part (05-04 to 12-08), about 220k words each. The bugs-logs folder holds 9 model runs on parts of it (157 suggestions); they are used as leads, never as labels.
  - **Sampling:**
    - **Exhaustive:** every paragraph or sentence of the oldest and newest versions where a context rule, a style rule other than echo, or a finding with a replacement fires (129 cases).
    - **Random:** 450 more, picked by SHA-256 order from units of at least 4 words.
    - Every finding in each case is labelled.
    - Labels: proper names come from the 90 unknown capitalised words that the manuscript repeats mid-sentence. Every other finding was judged one by one. For echo and cacophony, a finding counts as true when the repetition exists.
  - **First report:** 579 cases, 303 of them expecting nothing.
    - ES_QUEISMO_DARSE_CUENTA: 62/62.
    - SPELL_UNKNOWN_NAME: 99.5%.
    - STYLE_ECHO and STYLE_CACOPHONY: 100% by that definition.
    - STYLE_DUPLICATE: 1/2. The miss is «¿Qué qué?», which is intended.
    - ES_INTERROGATIVE_ACCENT: 2/6. It is wrong on the optative «¡Que tenga…!», on the echo questions «¿Que qué…?» and «¿Que no esperaba…?», and on the comparative «¿Como mi héroe…?».
    - SPELL_UNKNOWN: 11/163, 6.7%.
      - Its FPs: 92 names starting a sentence; 25 wrong replacements; 35 interjections, stutters, intended English and valid words the dictionary lacks.
      - Its replacements are right in only 8 of 34 cases. It proposes «enserió» for «en serio» and «tocia» for «tosía», and "fixes" valid forms such as beisbol, coctel, pudín and respóndeme.
  - **Rules never fired in 220k words:** ES_HABER_A_VER, ES_POR_AHI, ES_HECHO_AUX, QUEISMO_A_PESAR, QUEISMO_SEGURO, QUEISMO_ACORDARSE and ES_JAMAS. Their precision cannot be measured on this manuscript.
  - **Diffs between versions:** 659 small edits by the writer, kept as T3 leads. They include tasa→taza, si→sí, tu→tú, inicio→inició, Mientas→Mientras, repuesta→respuesta, hacía→hacia and musculo→músculo.
  - **Pending:** the user's decision on the two rules with a replacement below 98% (SPELL_UNKNOWN's accent fix and STYLE_DUPLICATE). gold.jsonl is uncommitted until then, because `bun run corpus` fails on the measured false positives.
- **L16** (2026-12-13). The user, after the L15 report, verbatim:
  - "Es que está mal, tú no tienes que hacer el paso 1 al paso 3. Se supone que el paso 1 es el input del paso 2, que es el modelo. El modelo procesa lo que deberíamos estar haciendo ahorita en el paso 1 y no debería haber ningún paso 3. No sé por qué existe un paso 3 en este caso. Yo no puse esa regla que tú mencionas. Te la habrás inventado tú y me la habrás atribuido, pero yo no la he escrito. Y en efecto, sí, el paso uno tiene que ser lo más confiable posible para reducir las fricciones. No me convence que pase comentario, porque los comentarios se utilizan para otras cosas, no para eso. La verdad es que para mí, si es que llega como un comentario al paso 2, donde el modelo los procesa, entonces lo que va a pasar simplemente es que yo preferiría para eso que no estén. Directamente que no estén, ni como comentario, ni como error de control de cambios."
  - Earlier, on «¿Qué qué?»: "¿Que qué? creo que está mal la primera tilde, pero es una expresión legítima." This is confirmed by DPD *que* §2.10.
  - **Decision: no merge.** The static findings are only the model's input. The model decides what reaches the writer, and nothing from the static pass goes to Word or to the profile on its own. Design step 3, D1, D3 and T5 are rewritten to match.
  - **Decision: the static pass must be as reliable as possible**, so that it does not add friction.
  - **Decision:**
    - SPELL_UNKNOWN loses its accent-only replacement. The unknown word is still reported to the model, with nspell's suggestions.
    - STYLE_DUPLICATE is removed. Its id is retired and never reused.
  - The 98% gate came from the pasted instructions that opened the session ("Toda regla con reemplazo que quede por debajo del 98 % pasa a comentario o se elimina; consúltamelo antes"). The user does not recognise it as theirs, so they are not its author.
- **L17** (2026-12-13). The user asked: "¿Por qué no podemos utilizar lo que alguien ya hizo?" They also said they have no Java, and neither will almost all users.
  - **Benchmark:** LanguageTool 6.6 ran as a local server with a portable Temurin JRE 21, and nothing was installed on the system.
  - **Results:**
    - Speed: the whole novel in 44 s, about 0.4 s per 12k part.
    - Memory and disk: about 620 MB RAM, 146 MB for the JRE and 391 MB for LT with all languages.
    - Volume: about 7 grammar alerts per part once the speller is off, against about 100 from stylistic-lint. QUEISMO was 62/62.
    - Recall on the writer's own spelling edits: LanguageTool's grammar rules caught 30 of 164, against 1 for ours.
    - Unknown words: the same name and invented-word noise in either tool. 4580 alerts come from only 235 distinct words. Keeping only lowercase words seen once leaves 63, about 40% of them real typos.
  - **Decision (user), verbatim:** "Está bien, me convenciste. Podemos usar lenguaje tool. Pero antes de instalarlo o lo que sea que tengas que hacer, explícame, hazme una propuesta de cómo se va a implementar. Porque pues nosotros tenemos una forma muy específica en la que queremos utilizarlo."
  - **Supersedes:** the exclusion of LanguageTool in Design ("Not included") and in L1.
  - **Next:** an implementation proposal for the user. Nothing is built before their approval.
- **L18** (2026-12-13). The user, verbatim: "Para mí mejor que no sea opcional." On packaging: "No me has dado el dato exacto cuánto crecería el instalador… Tenemos, por ejemplo, lo de voice que se descarga… siento que estás buscándote las más complicadas también."
  - **Decision:** LanguageTool is not optional for the writer. The only fallback is the safety net when it fails or is still downloading.
  - **Measured sizes:**
    - Hub installer 1.8.0: 134.8 MB. Server zip: 49.8 MB.
    - Temurin JRE 21: 49 MB zipped, 146 MB unpacked.
    - LanguageTool trimmed to Spanish: 92.9 MB zipped, 152 MB unpacked. The full build is 252 MB zipped and 391 MB unpacked.
  - **Trimming rules:**
    - The Spanish build keeps every language registration and its `common_words.txt`, which the language identifier needs, plus the English POS dictionary, which Spanish disambiguation needs.
    - It drops the other languages' resources and dictionary jars.
    - Output is identical to the full build on 575/575 corpus cases and 107/107 novel parts.
  - **Speed:** both builds are equally fast, 0.4–0.8 s per 12k part depending on machine load.
  - **Proposal:** download it like the voice model, through a pinned manifest, instead of shipping a catalog component.
- **L19** (2026-12-13). The user asked: "¿Y qué va a pasar con lo del lint que ya teníamos?" The answer given was as follows.
  - LanguageTool replaces the dictionary and the 10 context rules.
  - The echoes and cacophonies stay, because LanguageTool has nothing like them.
  - The gold corpus stays.
- **The user's reply, verbatim:** "Me parecen interesantes, pero deberían flag… hay personas que repiten mucho palabras… cada persona dice, no, es que yo repito demasiado el solo. Yo repito demasiado el aunque, yo repito demasiado el pero… Pero lo que yo sí creo es que tal vez deberíamos agregar una nueva categoría que sea de este nuevo step hacia el siguiente del agente, Porque la idea no es que sea un acumulativo… tú puedes tener un error de una tilde y en la misma oración al mismo tiempo tener un error de una repetición y al mismo tiempo en la oración tener un error de estilo… la gente lo que va a hacer es mergear cuando crea conveniente… o … que se vayan las dos sugerencias aisladas… necesitamos una categoría nueva… algo que pueda ser mergeado después o pueda después ser pasado directamente hacia el addon".
  - **The echoes:** they become a switch (workflow-canvas S3/T7 already plans "Quick checks" toggles fed by this step's rule groups). The writer should also be able to name the words they overuse.
    - Today the echo window skips words under 5 characters and stop words, so «solo», «pero» and «aunque» are never flagged.
  - **The model:** for each step-1 finding it either merges it with others in the same sentence into one suggestion, or passes it through to the add-in as is. This needs a new kind of item between the step and the model.
  - **Status:** the interpretation is pending the user's confirmation.
- **L20** (2026-12-13). The user, verbatim: "No, no es necesario una lista personal de palabras vigiladas. https://github.com/sadsnake1/word-smith, Este repo ya se tiene una eso con palabras repetidas y ellos no te obligan a tener palabras vigiladas a ti. Podrán tener ellos sus listas, pero pues tú como usuario no necesitas. Sobre el otro, sí, exactamente. Esa es mi idea. Que se pueda fusionarlo, lo dejarlo pasar tal cual."
  - **Checked against word-smith's `src/core/text-engine.ts`** (MIT):
    - `findRepetitions(tokens, windowSize, minLength)` counts a window of words.
    - It uses a built-in stop list (English) and crude stems.
    - There is no list of watched words and nothing to configure.
  - This gives S10 and S11. The tasks were rewritten as T9–T14, and T4b, T5, T6 and T8 are superseded.
- **L21** (2026-12-13). T13 done.
  - **Removed:** the lexical layer, the context layer, the dictionary, nspell and RLA-ES (25 files deleted).
  - **The -mente test:** a -mente word counts as an adverb when its base has at least 3 letters and the word is not in `NOT_ADVERBS_IN_MENTE`. This replaced the nspell check.
  - **Differential:** the style findings before and after were the same on 682 texts (107 novel parts plus 575 gold cases), 3,269 identical findings.
  - **Names:** echoes now skip names. A name is a word capitalised mid-sentence anywhere in the text. These echoes were hidden before by the lexical layer's overlap priority, and appeared as 6 false positives on character names.
  - **Corpus:** STYLE_ECHO 63/63 and STYLE_CACOPHONY 29/29. The runner skips the 305 expectations of retired rules, which are kept for measuring LanguageTool.
  - **Checks:** root `bun run check` exit 0, and the package's `check` exit 0.
  - **Not done:** the S11 echo-filter tuning (pero, aunque, solo) is still pending.
- **L22** (2026-12-13). T9 done: `ca29c71`, with its correction in `a339e5e`.
  - **Native review** (risk and resilience): granted by the user, approved, and acknowledged as lineage `review-860cbe03ace5f246`.
    - Only the T9 commit was reviewed. The range from `a8a0930` exceeded the lens budget because of T13's dictionary deletion.
    - Its advisory findings were all fixed in `a339e5e`: R1-001 (no size stop), R4-001 (no stall timeout), R4-002 (renames on Windows) and R4-003 (re-downloading verified zips).
  - **Independent checker (item 5):**
    - Passed: integrity, the strict filter, and voice download behaviour unchanged.
    - B1, fixed: a locked staging folder made `ensure()` reject and left the status stuck.
    - B2, fixed: an oversize body was written to the end.
    - N1, fixed: a transient stat error could delete a good install.
  - **Parent's own finding, fixed:** `app-word-session.test.ts` ran the real download into `isolated-hub/` at every test run. It now mocks `../languagetool`.
  - **Checks:** the root check passes, 1414 tests.
  - **Manual proof:** the module-installed LanguageTool serves `/v2/check` from the trimmed install.
  - **Not yet done:** a real download from the internet.
- **L23** (2026-12-13). T10 done: `03a33aa`, with its correction in `fab341b`.
  - **How it runs:** the main process starts LanguageTool under the existing supervisor when the backend posts `languagetool-wanted`, and stops it after 10 minutes idle.
    - It listens on 127.0.0.1:41731 only (`--public` is never passed).
    - The backend reads `STYLISTIC_LANGUAGETOOL_URL` from its env, which older servers ignore.
  - **Native review** (risk, resilience, reliability): granted by the user, approved and acknowledged as `review-6fa9ebc43624a906`. The text of its advisory findings was not kept: the parent's capture helper saved only the last lens's output. The helper is fixed.
  - **Independent checker (item 4):**
    - Passed: races, security, compatibility.
    - B1, fixed: a java that cannot start (missing or quarantined) raised an uncaught error in main. It is now reported as an exit, so the backoff runs.
    - Hardening, also fixed: `stop()` is final, and the backend message goes through a holder declared before `createBackend`.
  - **Checks:** root check 1436 tests, exit 0.
  - **Follow-ups (not blocking):**
    - A hard kill of the hub (Task Manager, crash) leaves java running on 41731. The next launch's java then fails to bind and backs off, while the orphan keeps serving. The orphan's file locks could block a future pin's replacement in T9. Candidates: a job object, or killing a stale listener at startup.
    - T10b: show LanguageTool's state (downloading, ready, failed) in the hub.
- **L24** (2026-12-13). The user chose "Filtradas al modelo (Recommended)" for unknown words (S6).
  - The filter applies per part: 89 alerts in 107 parts (0.83 per part).
  - 26 of them are words that repeat elsewhere in the book. These include real typos («musculo», «escalofrió») and inventions («miniesfera», «tanuki») for the model to discard.
- **L25** (2026-12-13). LanguageTool rule precision on the writer's novel (S3, S7).
  - **Method:**
    - A delegated judge covered 520 matches over 109 non-speller rules. It judged every match for rules with 15 or fewer, and a seed-7 sample of 15 for the 11 larger rules. It checked the DPD with dlexa where needed.
    - The parent spot-checked SI, COMA_SUJETO_PREDICADO, PREP_VERB, Y_E_O_U and COMMA_PARENTHESIS_WHITESPACE in context: all real errors.
  - **Allowlist** (at least 90% precision over 3 or more matches, or 100% on diacritic or spelling singletons), plus QUEISMO (62/62) and MORFOLOGIK_RULE_ES (filtered, S6):
    - HACIA_NO_TILDE 15/15, PREP_VERB 15/15, DETRAS_PX 14/14, ENSERIO 11/11, SI 10/10, ORDENES 10/10, ESTAS_TILDE 9/9, SE_CREO2 9/9;
    - DIACRITICS_OTHERS 8/8, ESTA_TILDE 7/7, COMMA_PARENTHESIS_WHITESPACE 7/7, ESTE_TILDE 7/7, DET_FEM_NOM_FEM 7/7, CUAL_SIN_TILDE 6/6, FRIO 5/5, SI_QUIERA 5/5;
    - Y_E_O_U 4/4, FUTURO_SUBJ_IND 4/4, DIACRITICS_VERB_N_ADJ 4/4, JUNTO_A 3/3, MAS 3/3, CONTRACCIONES 3/3, COMA_SUJETO_PREDICADO 10/11;
    - singletons TU_SIN_TILDE, DIACRITICS_00, SERA, ESTE_ESE_AQUEL_NOTILDE, DIACRITICS_03, DIACRITICS_02, COLERA, PASO, HACIA_TILDE, IRA_TILDE, SE_CREO, UNUSUAL_WITHOUT_ACCENT, HAZ_HAS, AUNQUE, EN_BASE_A.
  - **Borderline, left out:** TU_TILDE 13/15, PORQUE 13/15, AUN2 11/12. To be revisited with the T14 benchmark, since the model may discard hints (S10).
  - **Denylist examples, all at 0%:** UPPERCASE_SENTENCE_START (dialogue after «…» or «¿»), WHITESPACE_RULE (indentation), ESPACIO_DESPUES_DE_PUNTO, ONOMATOPEYAS (jajaja), COMMA_ADVERB, YA_QUE, COMMA_SINO, CAPITALIZATION_AFTER_QUESTION_MARK, EL_TILDE (misdiagnosis), SERIA, LEISMO, ES_MULTITOKEN_SPELLING_HYPHEN (stutters).
  - **Low precision:** QUE_TILDE2 73%, SINO_SI_NO 54% and AGREEMENT_POSTPONED_ADJ 14% are also out.
  - **Detail:** kept out of this public repository because it quotes the novel (L26): `stylistic-addon/.ignore/corpus/languagetool/` (`precision-2026-12-13.md`, `judgments-2026-12-13.jsonl`, `parts.json`, `parts-lt.json`).
- **L26** (2026-12-13). The parent found that `Disble/stylistic-hub` is a **public** repository. Commit `bb84a85` (unpushed) had put 575 sentences of the writer's novel in `packages/stylistic-lint/corpus/gold.jsonl`, and character names in three files.
  - The user chose "Fuera del repo (Recommended)": move the corpus to a git-ignored local folder, and rewrite the unpushed local commits so the novel never enters history. Tests in the repo use invented sentences only, and measurement against the novel runs on the writer's machine.
  - **Done:**
    - The real corpus and the LanguageTool measurement now live in `stylistic-addon/.ignore/corpus/`, which that repo ignores.
    - The committed `gold.jsonl` became 34 invented cases.
    - The branch history from `bb84a85` on was rewritten, so the commit ids named above before L26 are now stale. This includes the ids of the native reviews' acknowledged targets; those reviews covered the same code, minus the corpus text.
    - `bun run corpus` also measures a private corpus when `STYLISTIC_PRIVATE_CORPUS` names one.
  - **Old → new ids:**
    - `bb84a85` → `ca920a5`, `ca29c71` → `1fb8743`, `a339e5e` → `9f5d48f`, `a3bcfbf` → `01bb834`;
    - `03a33aa` → `2a59170`, `fab341b` → `ea1197d`, `c7bcb24` → `ce2812d`, `7a46d98` → `d5d62a2`.
    - The private-corpus option is `48c30c9`.
  - **Scan of every commit since the branch point:** no 6-word overlap with the novel and no character names. The two hits left are false: the dictionary credits («Juan Rey Saura») and an invented test sentence.
  - **Corpus runs:** the invented corpus scores STYLE_ECHO 9/9 and STYLE_CACOPHONY 4/4. The private corpus still scores 63/63 and 29/29.
  - **Rule from now on:** nothing derived from the manuscript is committed without a scan for 6-word overlaps with the novel and for character names.
- **L27** (2026-12-13). T11 done: `473c77b`.
  - **The step:** `static-check` runs after `load-profile` and records the findings, numbered `s1`, `s2`, … The model does not read them yet; that is T12.
  - **The LanguageTool adapter:**
    - It uses the L25 allowlist (40 rules), with `enabledOnly`.
    - It applies the S6 unknown-word filter.
    - It waits up to 15 s for the server, and each check times out after 20 s.
    - Any failure gives `[]` plus one log line (S9).
    - Added by the writer: after a 15 s readiness failure, checks skip LanguageTool for 60 s. This bounds the delay while the first-launch download is still running.
  - **Echoes:** from `stylistic-lint`, behind `groups()`, which returns `{ echoes: false }` until the Quick checks switch exists (S11).
  - **Overlaps:** a finding that overlaps one already kept is dropped, so LanguageTool goes first. The step mirrors the package's `withoutOverlaps`, and also drops empty and out-of-range findings.
  - **Replay:** an old persisted run has no `static-check` result, so the step runs fresh, and the later steps keep their stored outputs. Tests cover it.
  - **Boundary:** the parent allowed `adapters → stylistic-lint` in `.dharness/fallow.jsonc`, as that file's own comment says.
  - **Gold corpus through the live adapter:** 575 texts, 101 findings, 0 offset mismatches. QUEISMO 62, the filtered speller 16, ENSERIO 10, SE_CREO2 3, other rules 1 or 2 each.
  - **Checks:** root check, 1476 tests. Commit hooks green.
  - **RED:** observed for the adapters and the step order. `static-findings.test.ts` was written alongside its code.
- **L28** (2026-12-13). T12 done: `fae30a1`.
  - **What the model gets and returns:**
    - The correct-text prompt lists the findings in `<hallazgos-estaticos>`. With no findings, the prompt is byte-identical to before.
    - The model may add three optional fields: `covers` on its own suggestions, which is stripped before storage; `passThrough` ids; and `discarded` (`{id, reason}`).
  - **How pass-throughs are placed:**
    - The hub builds them as `track-change` suggestions from the finding's own offsets.
    - They are appended after the model's suggestions, so the existing `placeable` drops any that overlap; the model wins.
  - **Not built:** no new persistence (discards live in the recorded model output), and no separate overlap net. The add-in needs no change.
  - **How the scope was cut:**
    - The user caught overengineering in the first T12 brief. The parent then cut the brief before the writer finished.
    - After that, the user had the parent create the global `anti-overengineering` skill, run before any spec, brief or implementation.
    - An audit of this feature found these as overengineering:
      - T11's `withoutOverlaps` in `static-findings`, which duplicates `placeable`;
      - T9's aside-and-rollback swap (`.old`);
      - the orphan-java follow-up;
      - T10b, the status UI.
    - Removing them is pending the user's decision.
  - **Note:** pass-through suggestions are returned with the part, so the profile update sees them like any other suggestion.
  - **Checks:** root check, 1493 tests. Hooks green.
- **L29** (2026-12-13). The user chose "Quitar las 4 (Recommended)" for the four pieces the overengineering audit found.
  - **Removed from the code:**
    - T11's `withoutOverlaps` and its three tests. Findings are now only sorted and numbered; `placeable` already handles overlaps.
    - T9's aside-and-rollback swap. A folder already at the pin's path is a broken install of the same pin, so it is deleted and replaced.
    - Also cut, under the same gate: T12's unasked skip of a replacement equal to the flagged text, and its test.
  - **Dropped from the plan:**
    - The orphan-java follow-up. An orphan keeps serving, and the next hub uses it.
    - T10b, the status UI. The analysis works without LanguageTool, and the user has nothing to do about it (zero burden).
- **L30** (2026-12-13). The user said: "Claro, pero continúa, no te pares. Te estás parando mucho. No te pares."
  - **The anti-overengineering gate on the rest of the plan:**
    - S11's echo-filter tuning: cut. It does not trace to the user.
    - T14, the benchmark: cut. S4's cost is already measured at 0.4–0.8 s per part, and the error counts trace to no request.
    - T7: kept only for what was never exercised for real: the internet download and one analysis with the real model.
  - **T7 results:**
    - **Real download:** the pinned URLs went through `createLanguageTool` with the real `fetch` into a scratch root. Both zips matched size and sha256, the Spanish entries were extracted, and the status reached `ready` in 27 s. The install is 298 MB.
    - **Real analysis:**
      - The setup: this branch's `out/server` ran under Node on a scratch copy of the hub's `pi` and `certs`, with `STYLISTIC_LANGUAGETOOL_URL` pointing to the downloaded LanguageTool on 41731. The writer's configured model was GPT-6.1 Sol.
      - The input: an invented 704-character text.
      - The run completed with 0 dropped and 5 `track-change` suggestions:
        - four came from LanguageTool through the pass-through: QUEISMO «que» → «de que», «hacía» → «hacia», «Enserio» → «En serio», and the speller's «despareció» → «desapareció»;
        - one was the model's own: «Tu» → «Tú», a rule outside the allowlist.
    - **Cleanup:** java and the server were stopped, and the scratch copy of the credentials and the 298 MB install were deleted.
  - **Remaining:** the echo switch, which waits on workflow-canvas T7.
- **L31** (2026-12-13). Product change through the workflow-canvas session. The user, verbatim: "Yo preferiría que haya los tres interruptores."
  - **Groups:** `StaticCheckGroups` became `{ spelling, styleHabits }`. The `static-check` step skips LanguageTool when spelling is off, and the echoes and cacophonies when style habits is off.
  - **Defaults:** the mockup's, both on. Echoes being off by default had been the parent's choice, not the user's.
  - **Ownership:** workflow-canvas makes `groups()` read the stored switches.
  - **The other two items:**
    - The user chose "Medir y luego mostrar (Recommended)" for overused phrases and long sentences. Overused phrases: the user answered workflow-canvas "Claro, probemos." That is T8, word-smith's Spanish cliché pack, licence first, then measured on the novel and adapted. The user's words: "lo mejor sería que lo adaptemos a lo que tenemos nosotros. No solo tratar como de encajarnos a la fuerza sobre lo que otras personas han hecho."
    - Long sentences: workflow-canvas dropped them, citing design.md. The parent pointed out that the user's answer covered them too.
- **L32** (2026-12-13). T8, measured and built.
  - **Licence:** word-smith's `ws-lang-es.md` (release 1.9.5) has no licence line of its own. Its clichés fall under the repository's MIT licence; its Tatoeba-derived parts (CC BY 2.0 FR) are not used. The MIT notice is in `packages/stylistic-lint/THIRD_PARTY_NOTICES.md`.
  - **Measurement:** on the novel, 33 of the 199 entries hit, 87 times: 69 TP, 3 FP and 15 character-voice hits in dialogue. Evidence is in the private `stylistic-addon/.ignore/corpus/measure-t8/`.
  - **The user's decisions:**
    - "Solo las 24 (Recommended)": `STYLE_CLICHE` matches only the 24 entries at 100%, 63 hits, about 0.6 per part. The novel's own repeated expressions («se dio cuenta» 117 times, «regresó a ver», which is regional usage) were not added.
    - "No agregarlo (Recommended)" for long sentences: only 10 sentences in the whole novel exceed 50 words (8/10 worth splitting), and below 50 words precision falls to 40%.
  - **Built:**
    - The rule follows word-smith's slot syntax: whole words, any case, accents optional. It beats an echo inside it («de oreja a oreja»), which recovers the 2 hits the overlap rule had dropped.
    - Corpora: the invented one is 42 cases, all at 100%. The private one adds 2 STYLE_CLICHE labels, all at 100%.
    - In the backend, `overusedPhrases` keeps `STYLE_CLICHE`, `styleHabits` keeps the other `stylistic-lint` rules, and the default is off, as in the mockup.
    - `stylistic-lint` is now 0.2.0.
