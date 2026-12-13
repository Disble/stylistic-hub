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
- **Hunspell's first suggestion is often wrong for missing accents** ("despues" → "despees", "nadien" → "naden"), hence the accent-only replacement rule.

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
