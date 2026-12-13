# Where these files come from

- `es_EC.aff`, `es_EC.dic`, `LICENSE.md`, `MPL-1.1.txt`, `README_hunspell_es.txt`: copied unchanged from LibreOffice's dictionaries repository, folder `es/`, commit `79195b017e6d70151337856c59e7d13d311d6630` (2026-11-24). Its `description.xml` declares version 2.9 of RLA-ES (https://github.com/sbosio/rla-es).
- Do not edit these files. To add words the writer uses, use the linter's `userWords`. To report a missing standard form (for example *vámonos*, *cómpraselo*), open an issue upstream at sbosio/rla-es.
- After replacing them with a newer release, run `bun run embed:dictionary` and `bun run check`, and update the version in `THIRD_PARTY_NOTICES.md`. The test "does not know these valid forms" in `src/lexical/lexical.test.ts` fails when an update fixes a known gap; when it does, move the fixed words out of that test.
