# Roadmap

Task ids match the hub's proposal (`odd/tasks/static-checks.md` at the repository root). T4–T7 are hub work and are listed only so you know where they live.

> **Since L17 spelling and grammar are LanguageTool's** (T9–T12, in the hub). Item 2 below (more context rules) is **dropped**; item 1 now means measuring LanguageTool against the corpus's retired-rule expectations; this package keeps the style layer and the corpus. The sections are kept as history.

## Next, in order

### 1. Grow the gold corpus with real text (S7) — before any new rule

The seed has 29 synthetic cases. Precision means nothing until the corpus holds 500 to 1,000 sentences from real manuscripts, with their real errors and many clean sentences.

- **Format:** one JSON object per line: `{ "text", "expect": [{ "rule", "text", "replacement"? }] }`. See `corpus/README.md`.
- **Report:** `bun run corpus` prints precision and recall per rule.
- **Done when:**
  - the corpus has at least 500 cases, at least half of them clean;
  - every rule with a `replacement` reaches at least 98% precision;
  - a rule below that becomes a comment (no `replacement`) or is removed.

### 2. T3 — about 20 more context rules ("Errores frecuentes"): dropped (L17)

Same pattern as `src/context/context.ts`: a narrow trigger, positive and negative tests in `context.test.ts`, corpus cases, and a `ref`.

**Candidates with high precision:**
- *a ver* written *haber* in other contexts the corpus shows;
- *haya/halla/aya* after *se* (*se haya* → *se halla*, only with a place complement: comment);
- *valla/vaya* after *que* in wishes («que te valla bien» → *vaya*);
- *tubo/tuvo* before a participle or *que* («tubo que irse» → *tuvo*);
- *hierba/hierva*, *botar/votar* in fixed phrases;
- *sino/si no* («si no que» → *sino que*);
- *conque/con que/con qué* (comment);
- *asimismo/así mismo/a sí mismo* (comment);
- *a parte/aparte* (comment);
- *de más/demás* (comment);
- *porque/por que/porqué/por qué* beyond interrogatives (*el porque* → *el porqué*);
- *más/mas* in «mas que» (comment).

**Not by rule:** *aun/aún*, *solo* (never an error), *el/él* or *tu/tú* in general. These depend on meaning and stay with the model.

**Verify each `ref` against the DPD.** Today's are unverified.

### 3. T8 — clichés and fillers (muletillas)

- Phrase lists as data files under `src/style/lists/` (one phrase per line), matched by stem so inflected forms count (*mató dos pájaros de un tiro*).
- Rule ids `STYLE_CLICHE` and `STYLE_FILLER`; comments, severity low; each list can be turned off with an option.
- **Adopt the list before writing one.** word-smith's Spanish pack (`ws-lang-es.md`, a release asset of github.com/Sadsnake1/word-smith) has about 200 clichés. The repository is MIT, but **check the pack's own licence first** and record it in `THIRD_PARTY_NOTICES.md`.

### 4. Windows binary

- `bun run build:cli:win` produces `out/stylistic-lint.exe`. Cross-compiling downloads the Bun runtime for Windows; build on Windows if that is blocked.
- Nothing is published: the hub consumes the package from the workspace (`docs/hub-contract.md`). Bump `version` (and `VERSION` in `src/cli/cli.ts`) when the behaviour the hub sees changes, so logs and diagnostics name it.
- The package's licence follows the hub's (`package.json` says `UNLICENSED` until the user decides).

### 5. Open decision D5 — dialogue punctuation

Should the library check Spanish dialogue punctuation: the raya (—), «—Ven —dijo—. Ahora.», the full stop after the tag, the opening raya with no space after it? It is deterministic and useful for fiction, but the user has not decided. Ask before building it.

## Smaller improvements, when the corpus asks for them

- **"Uncommon words" for echoes.** word-smith marks only uncommon words. We skip function words and short words but not frequent content words («cosa», «decir»). If the corpus shows noise, add a frequency list of a few hundred words (check its licence) to the echo check.
- **Compound words with hyphens** («físico-químico») are checked as two words today.
- **Abbreviations** («Sr.», «etc.») end a sentence for the tokenizer, which only affects `SPELL_UNKNOWN_NAME` and cacophonies.

## Hub side (not in this package)

| Task | Where |
|---|---|
| T4 workspace wiring (`docs/hub-contract.md`), port `StaticChecker`, adapter, from findings to `anchor`/`context` | root `package.json` and tool configs, `src/backend/ports`, `adapters/stylistic-lint`, `analysis/static-findings` |
| T5 the `static-check` step, findings in the model's prompt with veto ids (no merge, L16), scope of the model | `src/backend/analysis/analysis-workflow` |
| T6 optional `rule` in API v1, the writer's word list, reject → word list | API v1, SQLite, feedback |
| T7 independent verification, including Word with thousands of track changes | the hub |
