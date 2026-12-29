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
- Citations and activity are optional reply fields, kept inside each stored turn. No migration. Clients that do not know them keep working.
- Citations come only from what a tool returned in that turn. The model cannot supply a URL.

## Tasks

- [x] T1 | S1, S5 | worker | Tool calls through the LLM port, recorded in observability | commit: the one that adds this file
- [ ] T2 | S1, S2, S4 | worker | Specialist source adapter and citations | dlexa, shipped with the Hub | commit: pending
- [ ] T3 | S1, S2, S3, S6 | worker | Web search behind permission, contract and `docs/api.md` | Exa through pi-web-access, optional own key | commit: pending
- [ ] T4 | S1-S6 | verifier | Independent review (permissions, shared LLM port) | commit: pending

## Log

L1. User: «recupera la sesión y continúa; pero estamos un poco escasos de tokens en esta ronda, así que te voy a pedir que deleges a workers un poco más en donde puedas»
L2. Two read-only explorations. The Hub has no tool loop, no outbound research client and no web dependency. Reply additions are compatible; the request schemas are strict, so an older Hub answers 400 to a new request field.
L3. dlexa 0.1.0 (RAE/DPD) returns JSON with canonical URLs, but reads rae.es HTML with a browser user agent, exits 0 on errors and has no LICENSE file. pi-web-access 0.49.0 (MIT) runs outside Pi as an MCP stdio server and searches with Exa without a key, rate limited.
L4. User decisions: «Sí, incluir dlexa en el Hub»; «Sí, y permitir una clave propia opcional» (Exa).
L5. T1 uses `runAgentLoop` from pi-agent-core 1.10.0. Worker: 12 tests RED, then 136 passed; types and lint clean. The investigator still gets an empty tool list.
