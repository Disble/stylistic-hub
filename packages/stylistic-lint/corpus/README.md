# Gold corpus

`gold.jsonl` holds one case per line:

```json
{"text": "Ya lo he echo todo.", "expect": [{"rule": "ES_HECHO_AUX", "text": "echo", "replacement": "hecho"}]}
{"text": "Te echo de menos.", "expect": []}
```

- `expect` lists every finding the text must produce: the rule id, the exact flagged text, and the `replacement` when the rule gives one. A finding not listed counts as a false positive.
- Clean sentences (`"expect": []`) matter as much as errors: they are what catches false positives.
- Prefer real sentences from real manuscripts, the writer's own above all, over invented ones. The 29 seed cases are invented and only prove that the report works.
- Add every case the model vetoes in the hub, once the hub records vetoes (proposal D6), with the outcome a human confirms.

`bun run corpus` prints true positives, false positives, false negatives, precision and recall per rule, and lists every mismatch. It exits 1 when any case does not match, so `bun run check` fails on a regression.
