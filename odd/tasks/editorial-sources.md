# Editorial sources: specialist lookups and permitted web search

Branch: `feature/editorial-sources`, from `feature/editorial-conversation` (a76fa9c). Local commits only.
Workspace scope: `../openspec/changes/editorial-inquiry`, task 3.1 (Hub side, without alternatives). Bun/Vitest, test-first.

## Specs

S1. "Consult specialist sources automatically. Request explicit authorization before open-web research. Show actual tool activity, a summary, numbered citations and inspectable sources. Prefer providers requiring no additional credentials." (proposal.md:17)
S2. "The Hub MUST distinguish specialist sources from open-web access." (spec.md:20)
S3. When the author declines: "THEN the investigator MUST NOT search the open web and MUST disclose the limitation." (spec.md:22-25)
S4. "THEN the plugin MUST identify the supporting source and allow inspection." (spec.md:27-30)
S5. "Record model usage, cost and inquiry activity through normal observability. No conversation-history browser." (proposal.md:16)
S6. Approved mockup, permission prompt: "Buscar en la web" / "No buscar", "El permiso vale solo para esta pregunta." It appears after the answer.

## Design

- The model gets tools through a new capability of the LLM port. `structuredCall` and its callers stay as they are. Pi's own agent loop is used if it fits; a hand-written loop needs a written reason.
- A source that fails does not fail the question: the model is told, and the answer discloses it.
- Web permission is never a pause in the middle of a call. The reply says that the web could help; the author's permission travels as an optional field of the next request and covers only that question. Without the field, the web tool is not even offered to the model.
- Web contract: the model may set `webSuggested` with its answer when it lacks a source and the web tool was not offered; the reply carries it as an optional `webSuggested: true`. With permission, the client sends `{threadId, question, allowWeb: true}`. A client only sends `allowWeb` after a reply with `webSuggested`, so an older Hub never sees the field. Any other value or absence means no permission. Permission is never stored as a preference.
- Web search calls Exa's hosted MCP endpoint through an existing MCP client, one search tool, without a key by default. pi-web-access itself is not embedded: it has no library entry point and brings nine dependencies for the same endpoint.
- The author's own Exa key lives in its own file under the Hub's user data, written only by main and read by the backend on each search, so no restart. Same protection as Pi's `auth.json` (plain text in the user's profile). It is not written into `auth.json`: Pi exports no writer for unknown services, and a second writer could overwrite the author's sign-ins. Never in SQLite, logs, spans, replies or the renderer.
- Citations and activity are optional reply fields, kept inside each stored turn. No migration. Clients that do not know them keep working.
- Citations come only from what a tool returned in that turn. The model cannot supply a URL.

## Tasks

- [x] T1 | S1, S5 | worker | Tool calls through the LLM port, recorded in observability | commit: f693b9e
- [x] T2 | S1, S2, S4 | worker | Specialist source adapter and citations | dlexa, shipped with the Hub | commit: 95d4dee and the one that checks this item
- [x] T3 | S1, S2, S3, S6 | worker | Web search behind permission, contract and `docs/api.md` | Exa, no key by default | commit: the one that checks this item
- [x] T3b | S1 | worker | Optional own Exa key in the Hub settings, with `ui-review` | commit: `feat(settings)` after T3; screenshots wait for the user
- [x] T4 | S1-S6 | verifier | Independent review (permissions, shared LLM port) | commit: 62d861e and the one that checks this item

## Log

L1. User: «recupera la sesión y continúa; pero estamos un poco escasos de tokens en esta ronda, así que te voy a pedir que deleges a workers un poco más en donde puedas»
L2. Two read-only explorations. The Hub has no tool loop, no outbound research client and no web dependency. Reply additions are compatible; the request schemas are strict, so an older Hub answers 400 to a new request field.
L3. dlexa 0.1.0 (RAE/DPD) returns JSON with canonical URLs, but reads rae.es HTML with a browser user agent, exits 0 on errors and has no LICENSE file. pi-web-access 0.49.0 (MIT) runs outside Pi as an MCP stdio server and searches with Exa without a key, rate limited.
L4. User decisions: «Sí, incluir dlexa en el Hub»; «Sí, y permitir una clave propia opcional» (Exa).
L5. T1 uses `runAgentLoop` from pi-agent-core 1.10.0. Worker: 12 tests RED, then 136 passed; types and lint clean. The investigator still gets an empty tool list.
L6. T2 checked live against rae.es with the author's local dlexa.exe. «solo» failed: dlexa repeats the article in its JSON (3,917,972 bytes for about 48,000 characters) and the limit was 1 MB. Raised to 16 MB; the same query then returned both entries. Citation titles lose the homograph digit and name the dictionary. The staging script has not been run for real: it is a build and waits for the user.
L7. Exa recorded live without a key: `web_search_exa` now requires `objective` besides `query`; one text content with `Title:`/`URL:`/`Highlights:` blocks.
L8. T3b contract: main passes `STYLISTIC_EXA_KEY_FILE` (absolute path, always set) to the backend; the file holds `{"key": "..."}` and is absent when no key is saved. No approved mockup covers this Settings section: it reuses the existing Settings patterns and its screenshots go to the user.
L9. T3 checked live against Exa without a key: two invented queries, five results each, about one second. Parent review found that a `---` line in a page broke the whole search or could pose as another result; now only `---` plus a complete header separates results. Known limit: Exa sends text only, so a page that copies the complete header cannot be told apart.
L10. T4 first review of a76fa9c..848b143: 479 tests passed, changes needed. Reproduced and fixed: Exa redirects could forward the query and the key; an answer sent in the same turn as a source call was accepted before the model saw the result; an answer in a failed response was accepted; dlexa errors exposed local paths; RAE queries had no maximum length; the Settings caption promised provider terms. Compared and left as in `structuredCall`: a stream that throws before finishing is not recorded. Not fixed on purpose: nested markers such as `[[99]1]`.
L11. T4 recheck of 62d861e: every finding closed (232 tests). It found one regression by inspection: a response cut by length ended the question instead of asking for the final answer. Reproduced (RED: "did not call submit (stop reason: length)") and fixed by removing that condition; 152 tests of the adapter and the inquiry passed. Not proved: a real model, the panels, and the real build of dlexa.exe.
L12. User on the panels: «negrita no se renderiza debe renderizar estas etiquetas si las usas». The panels now draw bold and italic only, so the instructions allow only those two formats.
L13. Six questions about invented texts with a real model (opencode-go/deepseek-v4.1-flash, the only opencode-go model the user allows), run twice. First run: right and well cited, but about 380 words each, one question used seven web searches and hit Exa's free limit, source numbers jumped, and Exa's error text reached the model. Fixed test-first: about 120 words with the answer first, cited sources renumbered from 1, at most 3 web searches per question (a blocked one shows as failed), fixed Exa messages, host name for untitled pages, "tú". Second run: about 115 words each. The checked quotes of the RAE and of six literary passages exist in their sources.
L14. User on the licence of dlexa: MIT, author Disble; the dlexa repository itself is handled by another session. THIRD_PARTY_NOTICES.md now names dlexa and what its executable includes (Cobra, pflag, mousetrap, the Go runtime). The v0.1.0 tag has no LICENSE file yet.
L15. Independent review of 83b7bb9..d7caba5 (openai-codex/gpt-6.3-astra): web permission, search limit, key and Exa messages hold. Fixed: a nested invalid marker could leave a `[1]` that names no source; an answer made only of invalid markers was stored empty and now fails like an empty one. Accepted: a page that copies Exa's complete result header, with or without a title. dlexa v0.1.0 was built with scripts/stage-dlexa.ts for the first time and answered a lookup. The user authorized the beta of the hub and the three plugins.
L16. User update: «La v0.1.1 ya está publicada, con licencia Apache-2.0 y binarios listos para descargar: https://github.com/Disble/dlexa/releases/tag/v0.1.1». The Hub pins dlexa v0.1.1 and THIRD_PARTY_NOTICES.md records the Apache-2.0 licence and its full text from the tag; the tag has no NOTICE file and its go.mod keeps Cobra v1.10.2, pflag v1.0.9 and mousetrap v1.1.0. This supersedes L14 for v0.1.1: the MIT statement and the missing LICENSE file described v0.1.0.
L17. Follow-up to d6cfda1: THIRD_PARTY_NOTICES.md now carries the full plain license texts for pflag v1.0.9 (cached module LICENSE, with both copyright notices and Google Inc. terms) and Go 1.27.0 (installed GOROOT/LICENSE, with Google LLC terms), alongside the unchanged dlexa Apache-2.0 text. Checked RED before the edit (both missing), then GREEN: pflag and Go texts match the local sources with newline normalization, dlexa Apache sha256 is unchanged, and the targeted Prettier and git diff checks pass. Documentation only; no build, install, network or dlexa change.
