# Editorial web recovery after Obsidian QA
Branch: `feature/inquiry-web-recovery` from `origin/dev` 310aed0. Hub only; keep the approved interface and the existing permission contract.

## Specs
S1. «Además, el permiso debió pedirme en mi primer mensaje, el permiso no está mal, esta mal que me lo haya pedido recien al segundo mensaje, y tuve que pasar un tercero para recibir una respuesta (de error)». Ask for permission at the first need for external evidence. QA: «pero eso en los manuales de escritura no es redundancia?» then «quiero una segunda opinión de internet». No automatic consent. Reuse `webSuggested` and per-question `allowWeb`; avoid spending a response before offering the choice. The granted question should use web search.
S2. «Segundo, la busqueda en internet no está funcionando. QA hecho en obsidian.» «mirate cómo funciona en gentle-shell, https://github.com/Gentleman-Programming/gentle-shell, y compara contra lo que tenemos hecho. Porque allí no hay mucho problema.» Recover when Exa answers «Exa alcanzó el límite gratuito de búsquedas.» using a keyless alternative after permission only. Distinguish failures without forwarding private details. Reproduced separately: multiline titles break Exa results or mix sources.
S3. «ok, pero que funcione». Verify the reported flow and real retrieval using synthetic inputs, without spending paid model calls or disclosing manuscript text.

## Tasks
- [x] T1 | S1 | worker | Prompt for consent at the first relevant question, then prioritize authorized research | commit 44ef554d0dfe45bffaa19da687f3d12273b4cd68
- [x] T2 | S2 | worker | Recover from Exa quota, preserve distinct results and safe failure messages | commit fd14e7386a8ade49795ed8a585353fa1cd3205bb
- [x] T3 | S1-S3 | verifier | Verify permission, quota recovery, live retrieval and compatibility | test evidence for commits 44ef554d0dfe45bffaa19da687f3d12273b4cd68 and fd14e7386a8ade49795ed8a585353fa1cd3205bb; no separate code

## Log
L1. «ok, pero que funcione»
L2. Obsidian beta.2: missing permission on the manual question; later repeated request consumed 11,107 ms then 10,931 ms. The matching model input recorded the fixed free-limit message. Synthetic public Keenable API returned five results. Reuse existing Pi MCP and the WebSearchSource port: pi-web-access 0.49.0 standalone requires a separate runtime and its own configuration and cannot reuse Pi subscription routing. Its public Keenable JSON endpoint needs no credential. A thin adapter avoids bundling the full extension and reading external profiles. No new search engine, paid routing, or change to approved UI.
L3. T2 Exa quota was simulated with MCP HTTP 200 and ai.exa/rateLimited; real Keenable returned five sources with a synthetic query; stub model selected one citation with 279-character excerpt. No real model or manuscript. Both QA questions made zero calls before consent. T2 passed 59 focused tests, independent verifier S2 and review-d525023db764d5d2 (advisory R4-001 non-success HTTP body lifecycle deferred).
L4. 3,477 tests across 323 files passed with coverage; independent verifier passed S1-S3 after fixing refusals, local references and quotations. Live Exa and quota-simulated real Keenable each produced five results with an in-memory thread/synthetic query and stub model, including an actual cited URL and excerpt; no pre-consent model or network, no inherited grant. No native Obsidian or paid model run and no publication.
