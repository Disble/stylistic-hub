# Fast mode for internal model calls

Objective: every internal model call asks the provider for its faster tier when the provider and model support it; off by default, one switch to turn it on (L4). Branch `feature/fast-mode` (worktree `stylistic-hub-worktrees/fast-mode`, from `origin/dev` 68702c7). Delivery: beta (server + hub), strategy ask-on-risk. Runner: vitest (`bun run test`).

## Specs

- **S1 — Fast tier per provider.** User: "En Gentle Shell nosotros tenemos algo que se llama modo fast para ciertos modelos. Uno de esos modelos es los modelos de OpenAI. Y lo que yo quiero es agregar ese modo fast para nuestros procesos internos." / "Mírale no solo para OpenAI, sino para obviamente todos los modelos que soporta Pi."
  All calls go through the one gateway (`src/backend/adapters/pi/pi-llm/`), so the tier is applied there and nowhere else. Scope, decided from the research (L2), one pure function `fastTierOf(model)` → payload change or none:
  - `openai` (api `openai-responses`) and `openai-codex` (api `openai-codex-responses`): `serviceTier: "priority"` (pi-ai native option). Models: ids matching `gpt-5.6-*` and `gpt-6*-{sol,astra,terra,luna}` (OpenAI's Fast list; Gentle Shell's `openai-fast-tier.ts` uses the same families).
  - `anthropic` (api `anthropic-messages`): top-level `speed: "fast"` through `onPayload`, no beta header. Models: exactly `claude-opus-5-5`, `claude-fable-5-2`, `claude-mythos-5-2`.
  - `google` (api `google-generative-ai`): request `service_tier: "priority"` through `onPayload`, models `gemini-4*`, `gemini-3*`, `gemini-2.5-flash-lite*` — **only if** the writer verifies in the installed `@google/genai` / pi-ai code that the field reaches the HTTP body; otherwise Google is left out and reported.
  - `openrouter`: `provider.sort: "throughput"` merged into any existing `provider` object through `onPayload`, every model.
  - Every other provider/model: request unchanged. Out of scope (L2): Azure (deployment-level setting), Bedrock (per-model support unverified), Mistral and Groq (contract-only tiers), Vertex, and providers with no fast option.
- **S2 — Never worse than standard.** If a call that carried a fast tier fails (any failure except the caller's abort or the overall timeout), the gateway retries it once without the tier, and from then on stops asking for fast for that `provider/model` until the server restarts. The overall timeout covers both attempts. One warning line is logged when this happens. Abort and timeout behave exactly as today.
- **S3 — Off by default, one switch.** User (L4, supersedes L1's default): "Y no, déjalo desactivado por defecto. Pero pues dale la opción para que lo active cuando quiera, obviamente." Stored on the server in the `preferences` row as a new column, default off (a missing row means off), through an append-only migration. Exposed by two new routes (additive; existing routes and schemas unchanged):
  - `GET /preferences/fast-mode` → `{ enabled: boolean, supported: boolean, model: string | null }` — `model` is the current default `provider/id` from Pi settings (null if none), `supported` is whether S1 changes a request for that model.
  - `PUT /preferences/fast-mode` with strict body `{ enabled: boolean }` → the same shape as GET.
  Same security/scope as `/preferences`. The gateway reads the switch on every call (no restart needed).
- **S4 — Switch in the hub.** On the Provider screen, one switch "Fast mode" (English, like the rest of the hub UI; off by default; off until the server answers), with one short line under it: when the current model is supported, that turning it on makes answers faster at a higher provider price (about double); when not, that the current model has no fast mode. Older servers (route 404) → the switch is not shown. Nothing else in the hub changes.
- **S5 — Docs.** `docs/api.md` documents the two routes; the server and hub changelogs come from the commits.

Assumptions (mine, marked): no per-provider settings, no cost display, no tier in the UI beyond S4.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 backend: tier, fallback, storage, routes, docs | S1 S2 S3 S5 | delegated (parallel units, disjoint surfaces) | in progress | |
| T2 hub: IPC + client + Provider switch | S4 | delegated (parallel with T1) | done (wiring in app.ts + fake-hub by parent; copy in English) | |
| T3 independent verifier (Risk item 1: migration) + real-call probe | S1-S4 | delegated verifier; probe inline | pending | |
| T4 beta release (server + hub) | — | inline, `release` skill | pending | |

## Log

- **L1** (2026-12-12, user, verbatim): "Bien, quiero que me des viendo otra cosa. En Gentle Shell nosotros tenemos algo que se llama modo fast para ciertos modelos. Uno de esos modelos es los modelos de OpenAI. Y lo que yo quiero es agregar ese modo fast para nuestros procesos internos. Me gustaría que esté activado por defecto. Pero claro, primero hay que saber cómo hacerlo y por eso te lo mencioné a Gentle Shell. Vas a buscar en Gentle Shell cómo hicieron esto del modo fast y vamos a hacer nuestra propia implementación de ello para nuestros propósitos. [Image #1] Mírale no solo para OpenAI, sino para obviamente todos los modelos que soporta Pi. Y esto se va a hacer en un worktree para sacarlo en una beta." (Image: Gentle Shell agent profiles with a per-agent "Fast" tier next to `openai-codex/gpt-6.1-sol`.)
- **L2** (research): Gentle Shell (`gentle-pi/lib/openai-fast-tier.ts`, `extensions/gentle-fast.ts`) only does OpenAI: `service_tier: "priority"` via `before_provider_request` for an allowlist, providers `openai`/`openai-codex`. pi-ai 1.2.0: native `serviceTier` only on openai-responses/codex; every API calls `onPayload(payload, model)` and uses its return (anthropic-messages.js:439 → `client.beta.messages.create(params)`). Anthropic fast mode: `speed: "fast"`, GA on Opus 5.5 ($8/$40), Fable/Mythos 5.2 ($16/$80); unsupported model → error; own rate limit (claude-api skill, platform.claude.com/docs/en/build-with-claude/fast-mode). OpenAI Fast: developers.openai.com/api/docs/guides/fast-mode (silent downgrade under ramp limits). Gemini priority: aistudio.google.com/docs/priority-inference (preview, silent downgrade). OpenRouter: `provider.sort: "throughput"`. Azure/Bedrock/Mistral/Groq need deployment config or contracts. Hub map: one gateway `pi-llm.ts` / `requestOf` (`pi-llm.helpers.ts:124-151`), no `onPayload` yet; settings table `preferences`; routes in `api-v1.routes.schema.ts`.
- **L3** Hypothesis (falsifiable): with fast on, a tiny call per signed-in eligible provider succeeds and the response reports the fast tier (OpenAI `service_tier`, Anthropic `usage.speed`); a forced failure falls back to standard. Probe in T3.
- **L4** (2026-12-12, user, verbatim): "Ah, cuesta el doble. Ok. Si cuesta el doble, pues vamos a tratar de ser un poco cuidadosos con el dinero de los usuarios. Y no, déjalo desactivado por defecto. Pero pues dale la opción para que lo active cuando quiera, obviamente." → S3 and S4 rewritten to default off; T1 and T2 told mid-flight (both still in progress).
- **L5** T2 done: 94 hub tests green (provider, fake-hub, ipc-provider, hub-api, preload). Parent wired `createFastModeApi` into `registerProviderIpc` (app.ts) and fake-hub; switched copy to English to match the hub UI ("Fast mode"). T2 did not observe RED for the preload test.
