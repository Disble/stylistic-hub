# Editorial conversation — first Hub round trip
Hub feature/editorial-conversation (origin/dev 3adc8f1); modules feature/editorial-inquiry.
Scope: first and subsequent contextual questions, not the research tools or plugin UI. Workspace: openspec/changes/editorial-inquiry.

## Specs
S1. «ok, puedes continuar autónamente, no necesitas informarme en cada paso» — «Implementar el contrato HTTP en el Hub, la conversación con Pi, la persistencia y el cliente compartido de las tres integraciones.»
S2. «Me parece el plan. Solo una cosa: esta feature se integra a los tres componentes de integración, obsidian, word, word before 2024. Todos tienen paridad en este tipo de funciones.»
S3. «En efecto, stylistic-addon es repo archived, así que el desarrollo de componentes nuevo siempre va al monorepo. Se lo construyó para tener paridad más ágil y consistente.»
S4. «Consulta con fuentes y alternativas (recomendada)» — «Desde Word podés investigar, contrastar y comparar propuestas. La consulta no modifica la sugerencia pendiente. Guardar y restaurar llegan en la segunda entrega.»

## Tasks
T1 | S1,S4 | parallel units: independent Pi investigator and persistent turn history, focused tests | done | 5500cd7
T2 | S1,S2,S4 | Hub HTTP contract, authorization, production wiring, docs and integration tests | done, independently verified (L9) | 7abfe78
T3 | S1–S4 | modules shared client, transport compatibility and cross-project checks | done | stylistic-modules 4426059

## Log
L1. ok, puedes continuar autónamente, no necesitas informarme en cada paso
L2. The first snapshot lives in stylistic-modules commit 27cb826. Hub owns HTTP; do not overwrite modules' released OpenAPI snapshot with an unreleased one. No releases, real provider spending, manuscript reads or edits, or archived code changes.
L3. Contract chosen: `POST /inquiries`, plain JSON, its own `inquiries` scope, one request per question (docs/api.md). No cancel route: a host that drops the connection abandons the call and nothing is stored. Temporary model, sources and alternatives come in later increments.
L4. Hub checks: full suite with coverage passed (302 files, 3,207 tests), lint and types clean. One earlier hook run had 1 failed test out of 3,207 while other suites ran at the same time; its name was not captured, and the next full run passed.
L5. Scratch probes on real SQLite and both shells, all passed: two simultaneous questions in a thread keep one turn and answer the other `conflict`; a failed call stores nothing; a module without the scope gets 401 on both accesses; the hub token works on HTTPS only; a schema-13 server (3adc8f1) opens the upgraded database with its data.
L6. Risk item 2 (new permission) asks for an independent verifier. It ran out of quota before giving any verdict, so that verification is PENDING; L5 was run by the author.
L7. T3: hub-client `inquire()` plus its word-legacy wrapper, staged on feature/editorial-inquiry. Passed: 22 client tests, 205 word-legacy, 779 word, 136 obsidian, and the type checks of all three. dharness 1.17.0 now runs `bun check` in the word-legacy hook, which rejects the ES5 target. Its only switch is repository-wide; the user chose to leave the commit pending rather than turn it off. Do not bypass the hook. Cause confirmed in dharness 1.17.0 source (`ReadBunControls` reads the git root only); the user is taking it to the dharness team. Resume when dharness can exclude one plugin or the user decides otherwise.
L8. dharness 1.17.1 reads `bun-controls.json` per workspace. stylistic-modules 10221f0 turns `bun check` off in its four ES5 workspaces (word-legacy, core, design, hub-client) and T3 was committed as 4426059 with its hooks passing. The independent verification of L6 is still pending: the verifier ran out of quota again on ce835c5.
L9. Independent verification of 4f7cd4f against 3adc8f1: no blockers, closes L6. 165 targeted tests passed; authorization, isolation, failures, migration 14 and the pipeline step pass. Its documentation advisory (category limit, trimmed question) was fixed in docs/api.md. Shown by code and lower-level tests only, not by an HTTP test of their own: the 409 of two simultaneous questions, analysis and feedback rows staying equal, and clearing a model set on `editorial-inquiry`.
