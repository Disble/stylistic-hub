# Gold corpus

`gold.jsonl` holds one case per line:

```json
{"text": "El silencio de la casa era un silencioso castigo.", "expect": [{"rule": "STYLE_ECHO", "text": "silencioso"}]}
{"text": "Te echo de menos.", "expect": []}
```

- `expect` lists every finding the text must produce: the rule id, the exact flagged text, and the `replacement` when the rule gives one. A finding not listed counts as a false positive.
- Clean sentences (`"expect": []`) matter as much as errors: they are what catches false positives.
- Only real sentences, from real manuscripts. The 29 invented seed cases were replaced on 2026-12-13.

## Where the cases come from

The writer's novel, two dated versions of the whole manuscript (the oldest and the newest), cut into paragraphs, and into sentences when a paragraph has more than 40 words:

- **Exhaustive:** every unit where a context rule, a style rule other than the echo, or a finding with a `replacement` fired when the corpus was built. Precision is measured where a rule fires, so these decide whether a rule stays.
- **Random:** 450 more units of at least 4 words, the first ones in SHA-256 order of their text. They give the clean sentences and the real false-positive rate of spelling, names and echoes.

## How a finding is labelled

Every finding in a case is labelled, because an unlisted one counts as a false positive.

- `SPELL_UNKNOWN`: true when the word is wrong in its sentence (*agiles*, *tocía* for *tosía*, *enserio* for *en serio*). False for names, interjections and stutters the writer meant (*Jajaja*, *M-Me*), intended foreign words, and valid words the dictionary lacks.
- `SPELL_UNKNOWN_NAME`: true for a proper name (the words the novel repeats capitalized inside sentences) or a misspelling; false for a valid or intended foreign word.
- Context rules: true only when the fix is right under the DPD.
- `STYLE_ECHO`, `STYLE_CACOPHONY`: true when the repetition or the shared ending exists; whether it bothers the reader is the writer's call.
- Add every case the model vetoes in the hub, once the hub records vetoes (proposal D6), with the outcome a human confirms.

`bun run corpus` measures only the rules this package emits (`STYLE_ECHO`, `STYLE_CACOPHONY`): it prints true positives, false positives, false negatives, precision and recall per rule, and lists every mismatch. It exits 1 when any case does not match, so `bun run check` fails on a regression.

## Expectations of retired rules

Since L17, spelling and grammar come from LanguageTool. The expectations of `SPELL_UNKNOWN`, `SPELL_UNKNOWN_NAME` and the `ES_*` context rules stay in `gold.jsonl` and are not relabelled: they are the reference against which the hub measures LanguageTool rule by rule (S7). The runner skips them and prints one line saying how many. Their labels are in the section above.
