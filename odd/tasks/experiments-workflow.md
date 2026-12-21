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

- [ ] T1 · S1, S5 · delegated · Status: in_progress (ready for parent dispatch) · Workflow: Results available from the first completed test without closing, close from Results without a separate report gate, keep the original Problem and test run confirmation · proof: behavior tests for those three rules under the runner · commits: pending
- [ ] T2 · S2, S5 · delegated · Status: pending · Step 2 List/Canvas tabs showing the same cards (tests and agent cards), completing the flow without opening the canvas · proof: behavior tests for both tabs and the no-canvas flow · commits: pending
- [ ] T3 · S3, S4, S5 · delegated · Status: pending · Shared Metrics Steps inspector; retire the duplicate experiment StepTab and the tests exclusive to it (preserve distinct Text, Result, crumbs, shared/integration assertions) · proof: behavior tests for the shared inspector plus removal evidence for the retired UI and its exclusive tests · commits: pending
- [ ] T4 · S4, S5 · delegated · Status: pending · Shared Text in Metrics and Experiments (one panel versus original + replay); no Metrics Results · proof: behavior tests for the one shared panel in both screens and the absence of Metrics Results · commits: pending
- [ ] T5 · S5 · parent verification (no source write) · Status: pending · Full real-renderer fixture walkthrough and screenshots, plus docs readback · proof: walkthrough evidence, screenshots and docs readback reported by the parent · commits: pending

## Log

L1. User, original request (verbatim; attached images recorded as markers): «Y no solo es eso. Por ejemplo, tienes una sección 3 que nunca usas. [Image #1] El canvas debería ser transversal a los pasos. Además, [Image #2] [Image #3] [Image #4] en lugar de volver a hacer UIs nuevas para mostrar los steps, borrar toda esa vista y reutilizar lo que ya está hecho para metrics, que funciona mejor y ya está validado como mejor UI.»

L2. User, later design correction (verbatim): «Entonces en teoría todo lo que se veía en el canvas se veía como una lista también. Y todo lo que estaba como lista se veía dentro del canvas, como una tarjeta.» Supersedes the former "standalone canvas" direction.

L3. User, priority request (verbatim): «Espera, yo estoy viendo aquí una cosa. Está la parte de la utilización. ¿Y dónde está la parte del workflow que estábamos hablando antes?»

L4. Accepted plan (assistant text quoted verbatim, user approval identified separately): «primero el workflow; después, la reutilización de componentes»; «Problema → Pruebas → Resultados. Puedes consultar Results desde que termina la primera prueba. Ahí decides si volver a probar o cerrar. Cerrar guarda la conclusión; no desbloquea otra pantalla.» and «Lista / Canvas dentro de Pruebas. Son dos pestañas con las mismas pruebas y tarjetas del agente. Puedes completar el flujo sin abrir el canvas.» User authorization (verbatim): «ok, aprobado odd».

L5. Bookkeeping note: this document is new; no spec existed for this unit, and the old `odd/tasks/experiments.md` is untouched. The worktree baseline already carries 11 prior uncommitted UI changes (layout/cost) that must remain intact; never stage in blanket form, stage only the files of the task being committed.
