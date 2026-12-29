# Editorial conversation — first Hub round trip
Hub feature/editorial-conversation (origin/dev 3adc8f1); modules feature/editorial-inquiry.
Scope: first and subsequent contextual questions, not the research tools or plugin UI. Workspace: openspec/changes/editorial-inquiry.

## Specs
S1. «ok, puedes continuar autónamente, no necesitas informarme en cada paso» — «Implementar el contrato HTTP en el Hub, la conversación con Pi, la persistencia y el cliente compartido de las tres integraciones.»
S2. «Me parece el plan. Solo una cosa: esta feature se integra a los tres componentes de integración, obsidian, word, word before 2024. Todos tienen paridad en este tipo de funciones.»
S3. «En efecto, stylistic-addon es repo archived, así que el desarrollo de componentes nuevo siempre va al monorepo. Se lo construyó para tener paridad más ágil y consistente.»
S4. «Consulta con fuentes y alternativas (recomendada)» — «Desde Word podés investigar, contrastar y comparar propuestas. La consulta no modifica la sugerencia pendiente. Guardar y restaurar llegan en la segunda entrega.»

## Tasks
T1 | S1,S4 | parallel units: independent Pi investigator and persistent turn history, focused tests | in progress | pending
T2 | S1,S2,S4 | Hub HTTP contract, authorization, production wiring, docs and integration tests | pending | pending
T3 | S1–S4 | modules shared client, transport compatibility and cross-project checks | pending | pending

## Log
L1. ok, puedes continuar autónamente, no necesitas informarme en cada paso
L2. The first snapshot lives in stylistic-modules commit 27cb826. Hub owns HTTP; do not overwrite modules' released OpenAPI snapshot with an unreleased one. No releases, real provider spending, manuscript reads or edits, or archived code changes.
