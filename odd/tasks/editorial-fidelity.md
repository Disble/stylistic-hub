# Editorial inquiry: live steps, model choice, source excerpts and paragraph context

Branch: `feature/editorial-fidelity`, from the published beta (95f88d1). Panels: `../stylistic-modules/odd/tasks/editorial-fidelity.md`.
QA rejected the beta because the panels do not match the approved mockups. The mockups need data the Hub does not send yet. They hold private manuscript text: never open `design/editorial-query/` from a worker.

## Specs

S1. User, on the activity block: «ni se parece al mockup». The panel lists each step while it runs and its duration when it ends, including reading the card and writing the answer.
S2. Approved composer: a model selector whose first option is the usual model, marked "(habitual)", valid for that question only. proposal.md:19: "Allow a temporary model choice and manual retry without dropping context or drafts. No automatic model switch."
S3. Approved sources: each source shows a short text of what it says.
S4. User: «se daría de contexto el párrafo anterior y el siguente por temas de que el agente no puede pedir más párrafos bajo demanda». `surrounding` now holds neighbouring paragraphs; the instructions explain `before` and `after`, and the answer uses them instead of asking for text it already has. The text arrives as it is in the document: the instructions say that it may contain headings, scene breaks or marks of any form the author uses, that the model must recognise them by itself without expecting a given mark, and that text on the other side of a break may belong to another scene. User: «Simplemente no puedes asumir un grupo de separadores.»

## Contract

All additions are optional, so the published betas and older Hubs keep working.

- `GET /api/v1/inquiries/availability` → `{ available: true, progress: true, models: [{ id, name }], defaultModel: id | null }`. `id` is `provider/model`; `models` lists the usable models of the signed-in providers, no credentials. The client sends the new request fields only when it received these.
- `POST /api/v1/inquiries`, first question and follow-up, accept `progressId?` (16 to 64 characters of `A-Za-z0-9-`, made by the client, new for each question) and `model?` (an `id` of the list; one that is not usable answers 409 `no_model`). The model applies to that question only and never changes the saved choice.
- `GET /api/v1/inquiries/progress/{progressId}` → `{ steps: InquiryStep[] }`, `no-store`, `inquiries` scope, empty list for an unknown id. In memory only; removed when the question ends or fails.
- `InquiryStep`: `{ kind: 'read_card' | 'search_rae' | 'read_rae_entry' | 'search_web' | 'write_answer', state: 'running' | 'ok' | 'error', durationMs, query?, result? }`. `durationMs` of a running step is the time so far. `result` is a short plain text of what came back (entry title, or number of results), never provider error text.
- The steps split the whole time of the question: each ends when the next one starts, one is running until the question ends (lookups made in parallel aside), and a listed step never disappears. `read_card` lasts until the first lookup or until the answer starts. A lookup includes the time the model takes to read its result. `write_answer` starts when the model starts writing the final answer. Without parallel lookups their durations add up to the total. Nothing is invented: a step that did not happen is not listed.
- The reply carries the final `steps` when `progressId` was sent, and they are stored with the turn. It also carries `elapsedMs`, the real time of the question, which the summary shows: lookups made in parallel overlap, so their sum would be longer. `activity` stays as it is.
- `sources[].excerpt?`: up to 280 characters taken literally from what the tool returned for that source, cut at a word, plain text.

## Tasks

- [x] T1 | S1, S3 | worker | Steps through the LLM port, progress route, excerpts | Risk: item 3
- [x] T2 | S2, S4 | worker | Model list and per-question model, instructions about the paragraphs | Risk: item 3
- [x] T3 | S1-S4 | verifier | Independent review

## Log

L1. User, rejecting the beta: «Hay algunas diferencias con los mockups aprobados. La validación de QA es rechazado por no estar igual a los mockups.» «Durante la planning se habló de que se daría de contexto el párrafo anterior y el siguente por temas de que el agente no puede pedir más párrafos bajo demanda» «veo muchos problemas pequeños que básicamente ignorando el mockup y haciendo lo que de la gana sobre animaciones, trasiones, etc. Voy a soliticar una evaluación pixel perfect debido a las circunstancias.» «Y que sea transversal a todos componentes involucrados.» «AH, evaludación y corrección. Recuerdas que estas rechazado. Tu obligación es hacer que pase.»
L2. Polling and not streaming: Obsidian's `requestUrl` cannot stream and Word before 2024 uses XHR. `ProgressTracker` of the analyses is reused. Module tokens carry no module id to the routes, so the random `progressId` is what keeps one question's steps from another module.
L3. First version listed a running `write_answer` between two lookups and dropped it later, and did not count the rounds in between. Replaced by steps that split the whole time and never disappear. `elapsedMs` added because parallel lookups overlap.
L4. User on separators: «no puedes presuponer que ese será el separador en otros textos, sería un error quemar eso en el código. […] Simplemente no puedes asumir un grupo de separadores.» The instructions name no mark. 3,400 tests, 583 focused. Known and accepted: a provider that submits an answer beside a lookup may show the writing step early.
L5. Independent review of c1ea54f (openai-codex/gpt-6.3-astra), 583 tests passed. Blockers, reproduced and fixed: a lookup could stay `running` in the reply and in the stored turn when writing had started early; two questions with the same `progressId` wiped each other's steps. Also fixed: excerpts no longer go to the model, a failed model listing no longer hides the entry, models added after startup are listed, a model lost before the call answers 409, `model` has a maximum length. Writing that was not the final answer is the only step that may be taken back. 3,411 tests.
L6. Recheck of 42144b5: every finding closed except three narrow cases, now fixed: a failed fast attempt gives its writing time back at the retry; the `progressId` is claimed before any wait; a question's own model is looked up in a fresh list. The first fix of the last one refreshed the list on every model call of the hub and was sent back: only a question that names its model refreshes.
L7. Split for review into 4005fc3, 270173b and 2b3eabf (tree identical to 964aa6e). Native review approved the three. Its non-blocking findings, fixed here: availability answers within 3 seconds even if a sign-in check stalls; an answer cut by length is not the answer; the right lookup resumes after a withdrawn writing when lookups ran in parallel. Its fourth finding, that web lookups showed no count, was unfounded: they return the same shape as the others.
L8. CI job `api-contract` rejected 04cf4b4: the request is an inline `anyOf`, compared by content, so the two published shapes looked removed when both gained optional fields. They stay in the document exactly as published and the extended ones are named components. The check was not relaxed.
