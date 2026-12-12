# Pi progress states and images

Objective: while Pi works on a profile, show the real stages it goes through instead of one fixed label, and let the writer attach and view images in the Pi conversation.
Branch: `feature/pi-progress-images` (from `dev` at f047d9e, after `fix/profiles-server-ready` merged). Delivery: `ask-on-risk`. Runner: vitest (`bunx vitest run`), coverage gate `.dharness/vitest.coverage.mjs`.

## Specs

- **S1** — Progress states. User (verbatim): "siempre sale leyendo perfil y después de eso ya salió la acción directa. Sin embargo, es evidente que por detrás está haciendo más que solo leyendo el perfil, está leyendo el perfil, está editando, tal vez está pensando, etcétera. Entonces, pues yo quiero ver más estados, no quiero ver solo un estado random y que parece que está atascado en la primera etapa cuando realmente está haciendo un poco de todo. Mírate Gentle Shell, porque ellos tienen también una gestión de estado ante las respuestas de los modelos en el chat. Y mejórame esta parte de UX que no está tan buena."
  - The Pi reply shows the stage it is really in, driven only by real events, never by a timer that advances labels: reading the profile (backend prepares the request), waiting for the model (request sent, no stream event yet), thinking (the model's thinking events, only when the provider sends them), writing the changes (the `submit` tool's arguments streaming), checking the changes (the backend validates the revision). Today the single label is hard-coded in `src/renderer/profiles/pi-answer/PiAnswer.tsx:12`.
  - The live stage shows its elapsed time, and the label moves (a shimmer driven by elapsed time, as gentle-shell's working row does; still under `prefers-reduced-motion`). Finished stages stay visible as a compact list with their durations (for example "Thought for 12 s"), so the writer sees what Pi did.
  - Assumption (from pi's own TUI, which shows a "Thinking..." block): when the provider sends thinking text, it is available in a collapsed "Thinking" section of the reply, closed by default.
  - An error mid-way ends the stages and shows the error in the reply, as today.
- **S2** — Images. User (verbatim): "También dame la capacidad de agregar y ver imágenes porque Pi acepta imágenes."
  - The composer accepts images by an attach button, paste and drag-and-drop; attached images show as thumbnails with a remove control before sending.
  - Sent images appear in the writer's message in the thread; clicking one opens it larger, and Esc closes it.
  - Images go to the model with the request (pi-ai `ImageContent { type: 'image', data, mimeType }` in the user message content).
  - Only when the chosen model reads images (`model.input.includes('image')`); otherwise the attach control is disabled and says why.
  - Assumptions: images are resized in the renderer before sending so the request stays under the backend's body limit (`MAX_BODY_BYTES` 10 MB, `src/backend/adapters/http/api-v1/api-v1.constants.ts:4`); at most 4 images per message; images live only in the open conversation and are never written to disk; a too-large or unsupported file gives a typed message.
- **S3** — Constraints. Progress travels from the backend to the main process to the renderer with existing libraries (for example Hono's streaming helper and an SSE parser), justified in writing per AGENTS.md ("do not reinvent the wheel"); the backend uses pi-ai's streaming API (`AssistantMessageEvent`: `start`, `thinking_*`, `text_*`, `toolcall_start`/`toolcall_delta`/`toolcall_end`, `done`, `error`) in place of the blocking `complete(...)` in `src/backend/adapters/pi/pi-llm/pi-llm.ts`; the overall proposal timeout stays; the follow-up, Keep and Undo behavior of the Pi thread does not change; the API contract (`api-contract` CI job) stays valid and the docs describe the new behavior.

- **S4** — Find in the profile. User (verbatim): "Y una vez ya que estamos, también agrégame un buscador con Ctrl + F." (screenshot note: "quiero buscar algo, pero no sé donde está y hay mucho texto").
  - Ctrl+F in the profile editor opens a find bar, in both Live and Source views; typing highlights every match in the text and scrolls to the current one; Enter / Shift+Enter (and next/previous buttons) move between matches; a count shows "3 of 12" or "No matches"; Esc closes it and returns focus to the text.
  - Built on CodeMirror's official `@codemirror/search` (both views are CodeMirror), styled to the Profiles world.
  - Assumption: find only, no replace (replace was not asked).

- **S5** — Markdown in the chat. User (verbatim): "También, ya que estamos, no sé si es que esto ya está, pero si es que se envía Markdown, lo normal es que se renderice. El Markdown es algo aceptado dentro de estos chats."
  - Today Pi's reply is plain text (`src/renderer/profiles/pi-reply/PiReply.tsx:16`). Pi's replies render Markdown (paragraphs, bold, italics, lists, inline code and code blocks, links, quotes, tables), styled to the Profiles world, with an existing library (react-markdown with remark-gfm), never raw HTML from the model.
  - Links open in the system browser and never navigate the hub window.
  - Assumption: the writer's own messages keep their line breaks but are not rendered as Markdown, as in ChatGPT.

## Tasks

| ID | Specs | Route | Status | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1, S3 | delegated (context backstop) | pending | — |
| T2 | S2, S3 | delegated (context backstop), same writer after T1 (shared files: proposal request, pi-llm, use-pi-thread, PiComposer) | pending | — |
| T4 | S4 | delegated in parallel, own worktree `../stylistic-hub-worktrees/profile-find`, branch `feature/profile-find` | done (L8) | d9ec634, merged into dev 01a57c8 |
| T5 | S5 | delegated, `pi-progress-writer` after T2 (shared Pi reply files) | pending | — |
| T3 | S1–S5 | independent verifier if a Risk line names a high-risk item (T1 expected: item 4, stream ordering and abort) | pending | — |

## Log

- **L1** (2026-12-12, user's request, verbatim): "Perfecto. Yo lo veo funcionando muy bien. De allí Lo que yo sí estoy viendo es en la parte de la reacción de los mensajes, porque siempre sale leyendo perfil y después de eso ya salió la acción directa. Sin embargo, es evidente que por detrás está haciendo más que solo leyendo el perfil, está leyendo el perfil, está editando, tal vez está pensando, etcétera. Entonces, pues yo quiero ver más estados, no quiero ver solo un estado random y que parece que está atascado en la primera etapa cuando realmente está haciendo un poco de todo. Mírate Gentle Shell, porque ellos tienen también una gestión de estado ante las respuestas de los modelos en el chat. Y mejórame esta parte de UX que no está tan buena. También dame la capacidad de agregar y ver imágenes porque Pi acepta imágenes." Screenshots: the reply showing only "Reading the profile…", then the finished answer with Keep and Undo.
- **L2** (explorer, read-only): the proposal is one blocking `POST /documents/{id}/profile/proposal` (main `src/main/hub-api/profiles-api.ts:91-98`, timeout 200 s) → `profile-proposal.ts` (one `llm.structuredCall`) → `pi-llm.ts` forcing a `submit` tool with non-streaming `complete(...)`. pi-ai 1.2.0 streams `AssistantMessageEvent` with `partial` and `usage`. No backend→renderer streaming exists; the only progress pattern is the polled analyses workflow. gentle-shell uses pi's native working row ("Working", "Thinking..." in pi-coding-agent) with an elapsed-time-driven shimmer; it has no per-stage label list of its own. Images: pi-ai `ImageContent`, `UserMessage.content` array, `Model.input`, optional `model.inputLimits`; the backend's `getModel()` returns the full model (`src/backend/adapters/pi/pi-runtime.ts:19-27`).
- **L3** forecast: about 1,100 authored changed lines (T1 ~650, T2 ~450), over the 400-line slice heuristic; strategy applies only when publishing.
- **L4** (parent, before T1): CI `api-contract` fails on a breaking change to an existing route (oasdiff against the last server release), so streaming goes on a new route and the JSON proposal route stays. The server updates separately from the hub, so the hub must fall back when the server lacks the stream route or image support. T1 and T2 handed to one writer (`pi-progress-writer`) by reference to this document.
- **L5** (2026-12-12, user, verbatim): "Y una vez ya que estamos, también agrégame un buscador con Ctrl + F." Added as S4/T4; both editor views are CodeMirror, so `@codemirror/search` is the existing tool to adopt.
- **L6** (2026-12-12, user, verbatim): "No puedes paralelizarlo de control F?" T4 moved to its own worktree and writer (`profile-find-writer`), so it does not wait for T1–T2; it merges into dev on its own.
- **L7** (2026-12-12, user, verbatim): "También, ya que estamos, no sé si es que esto ya está, pero si es que se envía Markdown, lo normal es que se renderice. El Markdown es algo aceptado dentro de estos chats." Checked: not there (plain `<p>`). Added as S5/T5 for the writer already editing the Pi reply.
- **L8** (T4 done): `@codemirror/search` 6.7.3 with a find-only `createPanel` bar in Live and Source; count, highlights, Enter/Shift+Enter, arrows, Esc back to the text, selection seeds the search, "Ask Pi" hidden while the find field has focus. 12 screen tests (RED shown by removing the extension after writing them); coverage gate 1081 tests; full `bun run check` on dev after the merge passed (112 files, 1081 tests). Screenshots reviewed (Live and Source, "2 of 14"). Risk: none. Pushed dev for the beta.
