# Continue and cancel a profile conversation
Branch `feature/profile-chat` from origin/dev 9641658. Local work units, Vitest and UI preview. No build or publication.
Reuse the profile thread, existing request text, IPC request IDs and HTTP abort support; only glue is needed, not a session service.

## Specs

- S1. “El primero es que los mensajes son one shot. Es decir, solo puedo enviar un mensaje.” “Significa que solo recibe un mensaje y el siguiente mensaje inicia una conversación nueva. Cada conversación tiene la longitud de un mensaje.” Selected “Continue the conversation”: “After Pi replies, keep the thread and let Pi use prior messages, even after Keep or Undo. Run one request at a time.” Check the visible turns and outgoing context, scoped to the open profile, retaining the current text as authoritative.
- S2. “Y el segundo es que, por ejemplo, aquí hubo un typo al momento de escribir. Y se le envié sin darme cuenta. Entonces quería cancelar. Pero no había botón cancelar. Entonces, ese es el otro problema. Necesito un botón cancelar.” “Cancel will stop the active request and restore the message for editing in all three cases.” Check stop propagation, immediate correction and resend without late replies changing the thread or editor.

- S3. “Me gusta, pero me gustaría también agregarle como el mismo paso de confirmación para crear un nuevo chat.” “que tenga solo dos botones” · “New chat” / “Cancel” in the anchored confirmation popover. Dismissal, Escape and outside clicks keep the chat. Reset the conversation only, not the editor; finish an active request and resolve a proposal before reset.
- S4. “Conservar un chat por perfil (recomendado)” · “Al volver a A, retomás su conversación. B tiene la suya. Solo «New chat» con confirmación borra el hilo del perfil abierto. Al cerrar el Hub se descartan todos.” “Podés cambiar de perfil o sección sin perder la conversación.” “Sin persistencia en disco, sin listado de conversaciones y sin mezclar contextos entre perfiles.”

## Tasks

- [x] T1 · S1, S2 · parallel writers: conversation continuity (acc0fa1), request cancellation transport (f3e28f6) · Risk: item 4 (request lifetime)
- [~] T2 · S2, S4 · parent: connect Cancel, recover the draft, retain independent per-profile sessions · commit pending · Risk: item 4 (late replies)
- [ ] T3 · S3, S4 · parent: confirm New chat and verify the integrated chat · commit pending

## Log

- L1: Sí, sí está funcionando. Lo que yo tengo que decir no tiene que ver tanto con el cambio del voice, sino con el funcionamiento del propio chat. [Image #1]  Yo aquí tengo dos problemas. El primero es que los mensajes son one shot. Es decir, solo puedo enviar un mensaje. Y el segundo es que, por ejemplo, aquí hubo un typo al momento de escribir. Y se le envié sin darme cuenta. Entonces quería cancelar. Pero no había botón cancelar. Entonces, ese es el otro problema. Necesito un botón cancelar.
- L2: 2026-12-27 · Continue
- L3: 2026-12-27 · Continue the conversation. Significa que solo recibe un mensaje y el siguiente mensaje inicia una conversación nueva. Cada conversación tiene la longitud de un mensaje.
- L4: use-pi-thread.ts:49 only archives turns while a proposal is open; :55 sends the new request only. PiComposer.tsx:91 disables Send without a stop path. No queue or disk history. The backend already aborts streaming on disconnect (api-v1.proposal.helpers.ts:60).
- L5: A ver, a ver, veo que empezaste a hacer, pero parece que no estamos coordinados. ¿Qué entendiste? · Both writers stopped before writing code.
- L6: Ah, ya, si entendiste bien esa parte. Yo tengo una pregunta. ¿Cómo hacemos para cuando se quiere iniciar una nueva conversación? Porque estos son chats desechables. No es necesario guardarlos. Pero tampoco vamos a dejar que se acumule en un solo chat cosas infinitas. Así que me hace falta un trigger para generar un nuevo chat.
- L7: [Image #1] Me gusta, pero me gustaría también agregarle como el mismo paso de confirmación para crear un nuevo chat. O sea que el chat que tenga siempre se quede, a menos que haya una acción que genere un nuevo chat, y para esa acción me gustaría que haya una especie de tooltip, pero personalizado, como el que yo te muestro en la imagen, que tenga solo dos botones, así en plan de un tooltip me gusta pero me gustaría también agregarle como el mismo paso de confirmación para crear un nuevo chat o sea que el chat que tenga siempre se quede a menos que haya una acción que genere un nuevo chat y para esa acción me gustaría que haya una especie de tultip pero personalizado como el que yo te muestro una imagen que tenga solo dos botones así en plan de un tooltip de confirmación de confirmación.
- L8: cuál es esa decisión? · “Conservar un chat por perfil (recomendado)”
- L9: dale · Resume with S3-S4, using the existing Fluent components and renderer memory, no queue or disk history.
- L10: Reproduced in Edge at 1440x900: the second call contained only “Compactá esas dos reglas.”; no Cancel button. Bun timed out after capturing the result, Node completed the same probe. Transport (my6bbvir-6-8m5c): RED 8 failures, GREEN 134/134, parent 160/160 including server disconnect. Compared 14 ordinary GET/PUT calls with 18dfb64, identical stdout, stderr and exit. ESLint rejected the file-level IPC helper; moved it into registration.
- L11: f3e28f6 transport hooks green. S1 my6bbvfp-5-1bxm: 13 RED failures before the 30 s timeout; groups passed, combined worker run timed out at 31.57 s. Parent confirmed 127/127 in the long run, clean types after replacing the ES2024-only test assertion. Worker formatted the other writer's hub-call.test.ts; reviewed its diff and the full suite passed. IPC lint fixed, 5/5.
- L12: acc0fa1 passed all commit gates. Edge initially timed out on navigation during coverage; waiting for the editor proved the second request includes both the first question and the answer. T2 uses React useSyncExternalStore for the same conversation through workspace remounts.
- L13: T2 RED 5 failures (cancel, image, navigation and stale text); GREEN 57/57. Edge identified a second submission on Cancel: the DOM button became a submit button before default activation. RED on click cancellation, then preventDefault and 57/57, Edge passed edit, resend, late reply and switch. Fixed a missing JSX brace, an unused test parameter and missing JSDoc; typecheck and ESLint pass.
