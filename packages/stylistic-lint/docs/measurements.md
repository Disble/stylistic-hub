# Measurements

Everything that led to the design. Numbers come from a 2-core Linux workspace and will differ on the writer's machine. Rerun `bun run bench` and `bun run corpus` rather than trusting them.

## Dictionary and engine (2026-12-12)

- **Probes:** 49 words: clitics, conjugations, diminutives, superlatives, -mente adverbs, capitals, Americanisms and typical typos.
- **Results with RLA-ES 2.9 es_EC (LibreOffice) in nspell 2.1.5:** 44/49.
  - Valid forms it rejects: *cómpraselo*, *vámonos*, *pónganselo*, *cafecito*.
  - *jamas*, accepted because it is a real form of *jamar* (handled by `ES_JAMAS`).
- **Same dictionary in spylls** (a Hunspell reference): the same answers, so the misses come from the dictionary, not from nspell.
- **The generic `es` dictionary also misses *chévere*.** es_EC has it.
- **cspell-lib 10.7.0 with `@cspell/dict-es-es`:** the same 43/49 as nspell with the generic dictionary.
- **nspell:**
  - loading takes 0.65–0.77 s and about 75 MB of heap;
  - about 1.4 million distinct forms per second when every form is new;
  - about 3.3 ms per suggestion.
- **Hunspell's first suggestion is often wrong for missing accents** ("despues" → "despees", "nadien" → "naden"), hence an accent-only replacement rule. The gold corpus removed it: on real text it was right in 8 of 34 cases (below).

## Gold corpus on the writer's novel (2026-12-13)

575 cases from the writer's own manuscript (about 220,000 words, two dated versions); `corpus/README.md` says how they were picked and labelled. Precision per rule (`bun run corpus`):

| Rule | TP | FP | Precision | Note |
|---|---|---|---|---|
| ES_QUEISMO_DARSE_CUENTA | 62 | 0 | 100% | «se dio cuenta que», the writer's most frequent error |
| SPELL_UNKNOWN_NAME | 219 | 1 | 99.5% | the miss is English in quotes («Warning») |
| STYLE_ECHO, STYLE_CACOPHONY | 63, 29 | 0 | 100% | true when the repetition exists |
| ES_INTERROGATIVE_ACCENT | 2 | 4 | 33% | wrong on the conjunction *que* that opens a sentence: «¡Que tenga…!», «¿Que qué…?», «¿Que no esperaba…?», and on «¿Como mi héroe…?» (DPD *que* §2.10) |
| SPELL_UNKNOWN | 22 | 136 | 14% | 92 names starting a sentence; the rest interjections, stutters, intended English, and valid words the dictionary lacks (*ligeramente*, *aspersores*, *beisbol*) |

- **Removed after this measurement (L16):** the accent-only `replacement` of `SPELL_UNKNOWN`, right in 8 of 34 cases (it proposed «enserió» for «en serio», «tocia» for «tosía»), and `STYLE_DUPLICATE`, whose replacement broke «¿Que qué?».
- **Never fired in the novel:** ES_HABER_A_VER, ES_POR_AHI, ES_HECHO_AUX, QUEISMO_A_PESAR, QUEISMO_SEGURO, QUEISMO_ACORDARSE, ES_JAMAS. Their precision is unmeasured; their tests are their only evidence.

## Throughput (this repository, `bun run bench`)

A synthetic manuscript of 1,200,423 characters, words drawn from the dictionary by a Zipf distribution, cut into 104 parts of up to 12,000 characters at paragraph ends:

| Runtime | Load | Whole text | Mean per part | Slowest part | Heap |
|---|---|---|---|---|---|
| Bun 1.4.4 | 661 ms | 1,481 ms | 14.2 ms | 62 ms | 64 MB |
| Node 22.23 | 698 ms | 1,904 ms | 18.3 ms | 130 ms (first part, before the JIT warms up) | 100 MB |

The hub's backend runs on Electron's Node (V8), so the Node row is the one that applies. The 20,189 findings are not realistic: random text repeats stems far more than prose does.

## Placement in the hub (spike, 2026-12-12)

- On natural prose, every finding converted to an `anchor` and a `context` (the context grows word by word until it is unique in the part) passed the hub's `placeable()` rules.
- A finding fails only when its whole paragraph repeats verbatim in the part (for example «—Sí.» said several times). The model's suggestions have the same limit.

## Go (not measured)

`go-hunspell` (pure Go, claims to match Hunspell answer for answer) requires Go 1.27.1 and was not measured. Go was set aside for integration friction, not for speed (`docs/design.md`).

## T13: removing the dictionary (2026-12-13)

L17 moved spelling and grammar to LanguageTool. The lexical layer, the context layer, the embedded dictionary and nspell were deleted, so **the sections above that measure them (nspell and cspell probes, dictionary load, throughput with the dictionary) are history**, kept as written.

- **The -mente rule without a dictionary.** `isMenteAdverb` used `engine.correct(base)`. It is now: the base has at least 3 letters and the word is not in `NOT_ADVERBS_IN_MENTE` (adjectives such as *vehemente* and subjunctives of -mentar verbs such as *lamente*). Proof: the old style layer and the new one were run over the 107 parts of the writer's whole novel and the 575 gold cases (682 texts). `STYLE_ECHO` and `STYLE_CACOPHONY` findings (rule, start, end, text): 3,269 before, 3,269 after, **no difference** (51 of them cacophonies).
- **Corpus.** `bun run corpus` now measures only `STYLE_ECHO` and `STYLE_CACOPHONY` and skips 305 expectations of retired rules. Echoes on character names are now false positives: the lexical layer used to win the overlap on them. To be tuned under S11.
