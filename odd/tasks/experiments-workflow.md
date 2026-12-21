# Experiments workflow and shared Metrics UI

Objective: make the Experiments workflow transversal and usable without the canvas (Results from the first completed test, List/Canvas tabs in step 2), and reuse the already validated Metrics UI (shared Steps inspector, shared Text) instead of duplicating experiment UIs.
Branch `feature/experiments-odd-recovered`, worktree `out/.local-worktrees/experiments-preview`. Strategy: `ask-on-risk`. Runner: `bunx vitest run src/renderer/experiments src/renderer/metrics`.

## Specs

S1 — Workflow, unused section 3. «Por ejemplo, tienes una sección 3 que nunca usas.» Accepted behavioral decision in L4.

S2 — Canvas and list show the same things. «Es que el Canvas no tiene solo tarjetas generales, sino que también tiene test. Asimismo, la sección 2 de test no es solo test, sino también tiene tarjetas.» and «Entonces en teoría todo lo que se veía en el canvas se veía como una lista también. Y todo lo que estaba como lista se veía dentro del canvas, como una tarjeta.»

S3 — Reuse Metrics; delete the duplicate experiment UI. «en lugar de volver a hacer UIs nuevas para mostrar los steps, borrar toda esa vista y reutilizar lo que ya está hecho para metrics, que funciona mejor y ya está validado como mejor UI.» and «vamos a reemplazar esa UI. Hay que borrarla por completo, incluidas todas las pruebas. Habidas y por haber que tenía esa UI que se reinventaron teniendo ya una UI.»

S4 — Two-way sharing; Results stays in Experiments. «Yo haría como el doble camino, ¿no? O sea, esta de texto, que también está en metrics, y la de steps de metrics, que se ven para acá a experiments. La parte de results sí me parece muy exclusiva de experiments. En el mejor caso, podríamos tener un resulto en Metrix que sean solo las sugerencias, pero eso ya es más una idea que algo que realmente esté pidiendo.» and «Para reutilizar tendrás que generalizar componentes». The suggested Results for Metrics is explicitly excluded.

S5 — Approval of the proof checklist. «ok, aprobado odd». The agreed tests stay tied to T1–T5, not separate requirements.

## Tasks

Build only what is listed. Report any extra you think is needed instead of building it.

- [x] T1 · S1, S5 · delegated · Status: done · Workflow: Results available from the first completed test without closing, close from Results without a separate report gate, keep the original Problem and test run confirmation · proof: behavior tests for those three rules under the runner, plus preview/synthetic walkthrough and cleanup evidence in L6 · commits: 371f9d1b1c89833057b4114d929d00aacb552ff9
- [x] T2 · S2, S5 · delegated · Status: done · Step 2 List/Canvas tabs showing the same cards (tests and agent cards), completing the flow without opening the canvas · proof: behavior tests for both tabs and the no-canvas flow · commits: 60f9e677c695bc65a5e3a376877f23c6d4d21184
- [ ] T3 · S3, S4, S5 · delegated · Status: in_progress · Shared Metrics Steps inspector; retire the duplicate experiment StepTab and the tests exclusive to it (preserve distinct Text, Result, crumbs, shared/integration assertions) · proof: behavior tests for the shared inspector plus removal evidence for the retired UI and its exclusive tests · commits: pending
- [ ] T4 · S4, S5 · delegated · Status: pending · Shared Text in Metrics and Experiments (one panel versus original + replay); no Metrics Results · proof: behavior tests for the one shared panel in both screens and the absence of Metrics Results · commits: pending
- [ ] T5 · S5 · parent verification (no source write) · Status: pending · Full real-renderer fixture walkthrough and screenshots, plus docs readback · proof: walkthrough evidence, screenshots and docs readback reported by the parent · commits: pending

## Log

L1. User, original request (verbatim; attached images recorded as markers): «Y no solo es eso. Por ejemplo, tienes una sección 3 que nunca usas. [Image #1] El canvas debería ser transversal a los pasos. Además, [Image #2] [Image #3] [Image #4] en lugar de volver a hacer UIs nuevas para mostrar los steps, borrar toda esa vista y reutilizar lo que ya está hecho para metrics, que funciona mejor y ya está validado como mejor UI.»

L2. User, later design correction (verbatim): «Entonces en teoría todo lo que se veía en el canvas se veía como una lista también. Y todo lo que estaba como lista se veía dentro del canvas, como una tarjeta.» Supersedes the former "standalone canvas" direction.

L3. User, priority request (verbatim): «Espera, yo estoy viendo aquí una cosa. Está la parte de la utilización. ¿Y dónde está la parte del workflow que estábamos hablando antes?»

L4. Accepted plan (assistant text quoted verbatim, user approval identified separately): «primero el workflow; después, la reutilización de componentes»; «Problema → Pruebas → Resultados. Puedes consultar Results desde que termina la primera prueba. Ahí decides si volver a probar o cerrar. Cerrar guarda la conclusión; no desbloquea otra pantalla.» and «Lista / Canvas dentro de Pruebas. Son dos pestañas con las mismas pruebas y tarjetas del agente. Puedes completar el flujo sin abrir el canvas.» User authorization (verbatim): «ok, aprobado odd».

L5. Bookkeeping note: this document is new; no spec existed for this unit, and the old `odd/tasks/experiments.md` is untouched. The worktree baseline already carries 11 prior uncommitted UI changes (layout/cost) that must remain intact; never stage in blanket form, stage only the files of the task being committed.

L6. T1 committed as 371f9d1b1c89833057b4114d929d00aacb552ff9 (candidate base d4bbd81), as one coherent slice of ~1198 authored additions/deletions because the earlier single-layout/cost change and its tests are a verified dependency. Evidence: active experiment Results seen with tests; clicking Finish session in the synthetic browser preview stays on the experiment with Closed and the same Results; 190 experiments+preview tests before the layout-preview cleanup, 216 experiments+App tests after cleanup, spot 29 tests passed; pre-commit format/typecheck/dharness/coverage and commit-msg succeeded after corrections. First attempt failed on mixed staged/unstaged prior layout assertions and four style warnings; second passed functional tests but quality gates found the obsolete canvas miniature, an unused export and duplicate styles; fixed, no thresholds changed. Only the previously approved layout/cost (dependency) was included with T1, no unrelated work; the staged-only export was blocked and not run. Native committed assessment: medium, reviewDue false, under_budget, no independent verifier.

L7. T2 committed as 60f9e677c695bc65a5e3a376877f23c6d4d21184. Direct RED: absent Step 2 tabs and test card/live List parity; then focused experiments/metrics/preview 517 tests passed plus parent spot 48. Synthetic real clicks: 'Start test' on Canvas then List shows Running; the same Test 1, Requirements and Conclusion appear in both views. Pre-commit retries recorded transparently: initial Fallow unused exports and an intermittent ProviderScreen test (29/29 isolated, unrelated code unchanged), then per-file fallback coverage for an unreachable callback; both fixed in scope, full hooks format/dharness/typecheck/native coverage and commit message passed. Native assess committed range (base 371f9d1): medium, under_budget, reviewDue false, no verifier. The 944 authored changed lines are one coherent slice because retiring the standalone route and proving the same cards/spend in both tabs are inseparable. Scope note (not a blocker): a display-only fallback test without a stored agent card has no persisted comment or position; existing agent cards keep their controls. T3 is now in_progress.
