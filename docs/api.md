# Hub API v1

The HTTP contract the add-in's `HubAnalysisAdapter` is written against. The machine-readable contract is `GET /api/v1/openapi.json` (OpenAPI 3.1), generated from the same zod schemas that validate each request; this page explains how to use it.

## Access

- Base URL: `https://localhost:<port>/api/v1`, served by the hub on the port the add-in manifest names. Plugin modules that are not Word add-ins use the [local access](#local-access) instead.
- Every route requires `Authorization: Bearer <token>`. The task pane reads the token from `<meta name="stylistic-hub-token">` in `taskpane.html`, which the hub fills in when it serves the add-in. There are no accounts and no `/auth` routes: one hub serves one Windows user.
- The add-in served at the root gets the hub token, which reaches every route. A module served at `/m/<id>/` gets its own token, which reaches only the [scopes](#scopes) the module declared. Agents get the [agent token](#for-agents-the-mcp-endpoint), which reaches only the `observability` scope.
- Requests must come from loopback with the host `localhost:<port>` or `127.0.0.1:<port>`; CORS is granted only to `https://localhost:<port>`.

## Local access

A plugin module that is not a Word add-in (an Obsidian plugin) cannot trust the hub's certificate, so the hub serves the same API on a second access, plain HTTP on loopback only: `http://127.0.0.1:41732/api/v1` (the hub listens on `127.0.0.1` only, not on `::1`: with the IPv4 address held by another process, an IPv6 listener would let it relay the proof request; a plugin uses only the literal `127.0.0.1`, never `localhost`). It is the same router as the HTTPS access, in a shell with a stricter policy:

- It serves no add-in page and no `/m/<id>/` module, and sends no CORS header.
- Its Host names are `localhost:41732` and `127.0.0.1:41732`, from loopback peers only.
- It accepts only the token of a plugin module (a module with a `kind`), with the [scopes](#scopes) it declared, as `Authorization: Bearer <module token>`. The hub token and a Word module's token get `401 unauthorized` there, and a plugin's token gets `401` on the HTTPS access.
- `GET /hub-proof?module=<module id>&nonce=<32 to 128 lowercase hex characters>` needs no token and answers `200 {"proof": "<lowercase hex>"}`, the HMAC-SHA256 keyed by the module token (as UTF-8 text) of `"hub-proof:" + nonce`. A plugin sends a fresh nonce and checks the proof with its own token before it sends the token to that address, so a process that took the port first cannot collect it. An unknown module, a module that is not a plugin and a missing or malformed nonce all answer the same `401`. The route does not exist on the HTTPS access.
- The hub writes no address into a vault: the plugin holds this one as a constant.
- If `127.0.0.1:41732` cannot be bound (the port is taken), the hub logs it and tells the main process, which writes it to `update.log`; the HTTPS access and the hub go on, and the hub does not try another port. A screen for it is not built.

## Analyzing a document

1. `GET /status` tells whether the hub can analyze: `analysis.ready` is false, with a `reason` to show the user, until a provider and a model are chosen in the hub.
2. `POST /documents/{documentId}/analyses` with `{ genre, chunks: [{ id, text }] }` starts an analysis and answers `202` with it. `documentId` is the UUID the add-in keeps in the Word document; `genre` is stored on the document. The hub splits each chunk into parts at paragraph ends when it is too long for one model call, so a chunk may be up to a whole document.
3. Poll `GET /analyses/{analysisId}` until `status` is no longer `running`:
   - `completed`: every chunk has its suggestions.
   - `partial`: some chunks failed; each failed chunk says why in `error`, with the provider's own message; the others have their suggestions.
   - `failed`: no chunk succeeded.
   - `canceled`: `POST /analyses/{analysisId}/cancel` was called.

   While it is `running`, the analysis may carry `progress: { pass, section }`, for display only: `pass` is `static-check` (the Quick checks, which use no model and always report `section: checking`), `instructions` (the pass guided by the user's correction instructions, which runs only when there are any) or `correction` (the correct-text pass), and `section` is `reading`, `writing` or `checking`, taken from the model's own streaming signals. A client that does not know a `pass` should keep showing the last one it knew: `static-check` was added after `instructions` and `correction`. With parallel parts it is the least advanced running part, ordered by pass and then by section. It is `null` when no part is running (before the first part starts, and once the analysis settles), it is kept in memory, and a hub from before it omits the field, so treat it as optional. It is not a counter and says nothing about how long is left.
   The hub finds the analysis that is running with `GET /analyses?status=running`, which answers `200` with `{ analyses }`: every running analysis, the most recently created first, each in the shape of `GET /analyses/{analysisId}` plus `documentTitle`, the document's title as the hub shows it (`null` when it has none). `status` is required and `running` is its only value; anything else is a `400` `validation_failed`. The route is for the hub: it belongs to no module scope, so only the hub token reaches it. A server from before it answers `404`.
4. Apply each chunk's `suggestions`. Each has an `id` of 16 hexadecimal characters that is unique for good; its `anchor`, `context` and `justification` are never blank, its `anchor` is always inside its `context`, and a `track-change` always has `suggestedText`. Suggestions that break these rules are dropped by the hub and counted in the chunk's `dropped`.

`profile` on the analysis says what became of the document's style profile, which the hub updates once per analysis from every chunk: `pending`, `updated`, `unchanged` or `failed`. The analysis settles as soon as its suggestions are saved and the profile is updated afterwards, in the background, so `profile` is still `pending` for a while once `status` is no longer `running`; poll again if you need the outcome. A canceled analysis learns nothing and its profile stays `pending`. A failed profile update does not affect the suggestions. `GET /documents/{documentId}` returns the title, the genre and the profile as Markdown.

## Documents and profiles

The hub's Profiles section reads and edits the same profile the analyses update. Every document answer has the shape `{ id, title, genre, profile: { markdown, updatedAt } }`; `updatedAt` is null while the profile is still the initial template.

- `GET /documents` lists every document the hub has seen, the most recently changed profile first and the untouched ones last.
- `PUT /documents/{documentId}/profile` with `{ markdown, expectedUpdatedAt }` saves a profile the user edited and answers `200` with the document. `expectedUpdatedAt` is the `profile.updatedAt` the editor loaded (null for the template). If an analysis or feedback wrote the profile since, the hub saves nothing and answers `409` with a `conflict` problem, so the editor can reload and merge. The save runs in the same per-document queue as the analyses' own profile updates, so it never overwrites one that is still running. `markdown` is at most 200,000 characters. An unknown document is `404`.
- `PUT /documents/{documentId}/title` with `{ title }` sets the title the hub shows, kept over the Word name on later analyses; `null` goes back to the Word name. A title is 1 to 255 characters after trimming. Answers `200` with the document, or `404` for an unknown document.

- `POST /documents/{documentId}/profile/proposal` with `{ markdown, request }` asks the model to revise the profile the user has open and answers `200` with `{ markdown, summary }`. `markdown` is the editor's current text, not the stored one (at most 200,000 characters); `request` is what the user asks for, 1 to 4000 characters. The hub makes one model call with the profile agent's rules, applies only what the request asks, and writes nothing: a request that asks for no change (an explanation, say) returns the Markdown unchanged and answers in `summary`, and an empty template with a description of how the author writes gets its first rules drafted under the right sections. `summary` is in the language of the request. Only saving with `PUT .../profile` stores anything. An unknown document is `404` and no chosen model is `409` `no_model`; the body is strict.

`title` on a document is the hub's own title, else the Word name an analysis sent, else null.

### Following a proposal as it works

`POST /documents/{documentId}/profile/proposal/stream` takes the same body as the plain proposal, plus an optional `images` array of at most 4 items, each `{ mimeType, data }` with `mimeType` one of `image/png`, `image/jpeg`, `image/webp` or `image/gif` and `data` the picture in base64 (at most 2,000,000 characters). Images need a chosen model that reads them: otherwise the answer is `400` `validation_failed`. Images are passed to the model and never stored. An unknown document is `404` and no chosen model is `409` `no_model`, as for the plain proposal, and both answer before the stream opens.

Once those checks pass, the answer is `200` with `text/event-stream`. Each event has a JSON `data`, in this order:

| Event | `data` | When |
|---|---|---|
| `stage` | `{ "stage": "reading" \| "waiting" \| "thinking" \| "writing" \| "checking" }` | The proposal enters a stage the model or the hub really reached; a stage the model never reaches (`thinking` for a model that sends none) is not sent |
| `thinking` | `{ "text": string }` | A piece of what the model thought |
| `result` | `{ "markdown": string, "summary": string }` | The proposal, as in the plain route; exactly one of `result` or `problem` ends the stream |
| `problem` | `{ "code": string, "detail": string }` | The proposal failed after the stream opened, with a code from [Errors](#errors) |

Closing the connection abandons the model call. The overall limit of the plain proposal applies.

`GET /profile/proposal/capabilities` answers `200` with `{ stream: true, images: boolean, imagesReason?: string }`: `images` says whether the chosen model reads images, and `imagesReason` says why not, in words for the user. It belongs to no module scope, so only the hub's own token reaches it. A hub whose server lacks this route (a server from before the stream) uses the plain proposal route and sends no images.

### Sending the Word name

`POST /documents/{documentId}/analyses` takes an optional `title`: the Word document's name, 1 to 255 characters. The hub stores it as the document's Word name; a title set in the hub still wins. The request body is strict, so a hub older than this field refuses an analysis that carries `title` with `400 validation_failed`. An add-in that sends `title` must check the server version in `GET /status` first and leave `title` out for older hubs.

## Feedback

`POST /feedback` with `{ suggestionId, action: "accept" | "reject", comment? }` answers `202`. The hub learns from it in the background; `GET /feedback/{feedbackId}` says what became of it: `outcome` is `acknowledged` without a comment, otherwise `updated` or `ignored`, with the model's `summary`. If the hub cannot start learning from it, the `202` already carries `status: "failed"` with the `error`.

## Preferences

`GET /preferences` and `PUT /preferences` with `{ correctionInstructions }` read and save the user's standing correction instructions (at most `correctionInstructionsMaxLength` characters); `null` or blank text clears them.

`GET /preferences/fast-mode` answers `{ enabled, supported, model }`, and `PUT /preferences/fast-mode` with `{ enabled: boolean }` (unknown fields refused) saves the switch and answers the same shape. Fast mode is off until the user turns it on; while it is on, the hub asks the provider for its faster tier (higher price) in every model call that has one: OpenAI `service_tier: "priority"`, Anthropic `speed: "fast"`, Gemini priority inference, OpenRouter `provider.sort: "throughput"`. `model` is the chosen model as `provider/id` (`null` while none is chosen) and `supported` says whether that model has a faster tier; with `supported: false` the switch changes nothing. A call that fails at the faster tier is retried once at the standard tier, and that model is not asked for fast again until the server restarts. The switch is read on every call, so it takes effect without a restart. A server from before this route answers `404`.

## Pipeline

The Workflow screen reads the analysis pipeline from the server instead of knowing its steps. Only the hub token reaches these routes: they belong to no module scope. A server from before them answers `404`, and the hub then asks to update the server.

`GET /pipeline` answers `{ schemaVersion, steps, fastMode }`. Each step has `id`, `group` (`input`, `analysis`, `output`, `learning` or `on-request`), `order`, `fixed`, `usesModel`, the copy it shows (`title`, `summary`, `description`, and `modelHint` for a step that uses a model), an optional `icon` naming the picture of its card (`document`, `checks`, `instructions`, `sparkle`, `comment`, `feedback`, `person` or `assist`; a client that does not know a name draws a generic picture), `available` (with `unavailableReason` when it is `false`: today, no AI provider is signed in), `options` and, for a step that uses a model, `model: { chosen, effective, fallback }`. `chosen` is the `provider/id` saved for the step, or `null` to follow the model chosen on the Provider screen; `effective` is the model the step runs with now, or `null` when no model exists; `fallback` is `true` when the saved model is no longer offered (its provider signed out, or Pi retired it) and the step runs with the global model instead. An analysis never fails because of a per-step choice. Steps are sorted by `order`. The `static-check` step, "Quick checks", calls no model and has one `toggles` option, `groups`, with the `spelling`, `overusedPhrases` and `styleHabits` groups; spelling and style habits are on by default, overused phrases off; the analysis reads the saved switches on each part, so a change applies from the next analysis.

Each option has `id`, `kind`, `label` and its current `value`. The kinds are a closed set: `toggles` (`groups: [{ id, label, description, defaultOn }]`, value a map of group id to boolean that always holds every group, the saved switch or the group's `defaultOn`), `model` (value `provider/id` or `null`), `text` (`maxLength`, an optional `placeholder` with an example to show while the text is empty, value a string) and `fastMode` (`description`, value a boolean, and `supported`, which is `false` when the model chosen on the Provider screen has no faster tier, so the switch changes nothing). The `fastMode` option of the `correction` step, `fast-mode`, is the switch of `PUT /preferences/fast-mode`: its value is that stored preference, and saving it through `PUT /pipeline/steps/correction/options/fast-mode` with a boolean writes the same preference. A client that meets a kind it does not know leaves that option alone. `fastMode` is the switch of `GET /preferences/fast-mode`, shown with the pipeline.

`PUT /pipeline/steps/{step}/options/{option}` with `{ value }` (unknown fields refused) saves one option and answers the updated step. `value` must match the option's kind: a model is `provider/id` or `null` (which forgets the step's choice), a text is at most `maxLength` characters, a toggles value names only the option's groups. The `instructions` option of the `instructions` step is the standing correction instructions: it is saved where `PUT /preferences` saves them. An unknown step or option answers `404` (`not_found`); a value the option refuses answers `422` (`validation_failed`) and stores nothing.

`DELETE /pipeline/models` forgets the model chosen for every step, so all of them follow the model chosen on the Provider screen, and answers the pipeline as `GET /pipeline` does.

## Observability

What the backend recorded of its work (`observability.duckdb`, [architecture](architecture.md#observability-file)) can be read here: the hub's metrics screens and an agent read it. Every route is a `GET` under `/observability/`, belongs to the `observability` [scope](#scopes), and changes nothing. A server from before them answers `404`.

Every route takes the same optional filters in its query: `from` and `to` (ISO 8601 instants with their offset; a period is half-open, so a request counts when it started at or after `from` and before `to`; leave one out for no bound), `step`, `model`, `documentKey`, `promptVersion`, `case` (`error`, `mejora` or `variante`), `category` (such as `gramatica`, `estilo`) and `severity` (`high`, `medium` or `low`; both free text of up to 64 characters, as a suggestion kept from before the record may carry another value). `analysis=latest` (the only value) keeps what the newest analysis of each document produced, the one whose first step started last, whatever the period (an analysis with no document counts as its own; one kept from before the record has no step to date it and is left out); the MCP tools take it too, as part of the route's query. A request has no case, category or severity, so with any of them the figures count only the requests that wrote one suggestion matching all of those given. A suggestion belongs to the model request of its analysis, chunk and part whose step is `correction`: that is where its step, model, prompt version and time (the request's end) come from. When a suggestion has several decisions, the latest one counts; `accepted` and `rejected` count suggestions, not decisions. A query that does not fit (an instant that is no date, an unknown `case`, a `limit` over 200) answers `400` `validation_failed`. A file that does not exist yet answers empty results and is not created; a file DuckDB cannot read answers `500` `internal_error`.

- `GET /observability/totals` answers `{ requests, inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens, reasoningTokens, cost, suggestions, accepted, rejected, analyses }`, with `analyses` how many analyses the filters leave (those with a matching step or suggestion).
- `GET /observability/breakdown?by=` with `by` one of `step`, `model`, `document`, `promptVersion`, `case`, `category` or `severity` (required) answers `{ rows }`, one row per value: `{ key, title, step, firstSeen, lastSeen, requests, tokens, cost, suggestions, accepted, rejected, previous }`. `title` is the document's title as the hub shows it when grouped by `document` (`null` when the hub no longer has it, and for any other dimension). `step` is, for a prompt version (a hash on its own), the step most of its requests ran in; `null` for any other dimension. `firstSeen` and `lastSeen` are when the first and the last request with this value started, over the whole record whatever the period (`null` for `case`, `category` and `severity`, and for a value no request has). `rejected` counts suggestions the author rejected. `key` is `null` for what has no value (a suggestion kept from before the record has no model). `tokens` is input plus output plus cache-read plus cache-write. `previous` holds the same six figures (`requests`, `tokens`, `cost`, `suggestions`, `accepted`, `rejected`) for the period of equal length just before `from`, with zeros for a value that period never had, or is `null` when `from` or `to` is left out. Grouping by `case`, `category` or `severity` counts suggestions only, since a request has none of them. Rows come largest `tokens` first; sorting is the screen's work.
- `GET /observability/series` answers `{ rows }`, one per day (in the computer's time zone) with a model request, oldest first: `{ day, inputTokens, cacheReadTokens, outputTokens, cost, inputCost, cacheReadCost, outputCost }`; the three costs are the catalog price of each kind of token, summed, and `cost` is the total the provider reported, which can differ from their sum.
- `GET /observability/author` takes only the period and the filters (the Metrics charts use the period and the document) and answers `{ weeks, analyses, categories, headline, previous }`. `weeks` has one row per week (the computer's own, starting on Monday) of when a suggestion was made, oldest first: `{ week, accepted, rejected, notReviewed }`, with `week` the Monday as `YYYY-MM-DD` and the author's latest decision on each suggestion; a suggestion kept from before the record has no time and is left out. `analyses` has one row per analysis with a recorded `static-check` step, oldest first: `{ analysisId, startedAt, words, suggestions }`, with `words` the runs of non-space characters in the text of all its parts and `suggestions` every suggestion the analysis has; an analysis from before the record has no such step and is left out. `categories` is one row per category, the most suggestions first: `{ category, suggestions, accepted, rejected, notReviewed }`. `headline` is `{ acceptedShare, suggestionsPerThousandWords }`: accepted over accepted plus rejected, and the suggestions of the listed analyses per 1,000 words of their text, each `null` where there is nothing to divide by. `previous` is the same two figures for the period of equal length just before `from`, or `null` when `from` or `to` is left out.
- `GET /observability/analyses`, `/requests` and `/suggestions` answer `{ items, total }`, newest first; `total` is how many rows the filters leave. `limit` (1 to 200, default 50) and `offset` (default 0) page them.
  - An analysis is `{ analysisId, startedAt, status, documentKey, documentTitle, parts, requests, tokens, cost, suggestions, accepted, rejected, durationMs }`, with `accepted` and `rejected` the suggestions of the analysis (that match the filters) by the author's latest decision on each. `status` and `documentTitle` come from the hub database and are `null` when it no longer has the analysis or document. An analysis kept from before the record has suggestions and no steps: its figures are zero, `startedAt` is `null`, and it comes last. Extra parameter: `search`, text in what any step of the analysis received or answered, ignoring case; `%` and `_` are plain characters.
  - A request (a step that called the model) is `{ id, analysisId, startedAt, documentKey, documentTitle, step, part, model, promptVersion, preview, durationMs, tokens, cost, suggestions, rejected }`, where `preview` is the first 200 characters of what the model received. Extra parameters: `minDurationMs`, `minRejected`, `search` (text in what the model received or answered, ignoring case) and `sort` (`started`, the default, or `duration`; both put the largest first). The answer also carries `cost`, `tokens`, `suggestions` and `rejected`, their sums over all the matching requests (not only the page), computed with the same filters, thresholds and search.
  - A suggestion is `{ id, analysisId, suggestedAt, case, origin, category, severity, step, part, body, decision, documentKey, documentTitle }`, with `step` the step of the request that wrote it (`null` for one kept from before the record) and `part` its part number, with `body` the suggestion as the hub stores it, an object, `origin` `model`, `static` or `null`, and `decision` `accept`, `reject` or `null`. Extra parameters: `decision` (`accept`, `reject` or `none`) and `search` (text in the stored suggestion, ignoring case). The answer also carries `requests` and `analyses`, how many distinct model requests and analyses all the matching suggestions (not only the page) come from. The answer also carries `requests` and `analyses`, how many distinct model requests and analyses all the matching suggestions (not only the page) come from.
- `GET /observability/analyses/{analysisId}` answers `{ analysisId, status, documentKey, documentTitle, spans, suggestions }`: every step of the analysis in time order with every column the record keeps (`system`, `input` and `output` included), and its suggestions, each with `spanId` (the step that produced it, `null` for one kept from before the record), `case`, `origin` and the author's decision. An analysis neither the record nor the hub database knows answers `404` (`not_found`); one only the hub database knows answers with no steps.

### For agents: the MCP endpoint

`/observability/mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server (streamable HTTP, no sessions: `POST` only, `GET` and `DELETE` answer `405`) over the same record, for an agent such as Claude Code to read what the hub asked the models and what came back. It offers eight read-only tools. Seven are one per route above except `author`, named `totals`, `breakdown`, `series`, `analyses`, `requests`, `suggestions` and `analysis`; each takes the route's query (or its `analysisId`), is checked by the route's own schema, and answers the route's JSON as text. `analysis` gives each step's `system`, `input` and `output` as their length in characters (`textLengths`) instead of the text: in full, one analysis of one part came to some 260,000 characters, more than Claude Code takes from a tool. The eighth, `text`, takes an `analysisId`, a step's `spanId` (its `id` in `analysis`) and which `text` (`system`, `input` or `output`), and answers that text as it was, plain. An argument the schema refuses, or an analysis nothing was recorded for, is a tool error, not an HTTP error. The endpoint is not in `/openapi.json`.

Ten more tools carry experiments and their canvas: replays of recorded parts with a change, compared with what the author accepted and rejected. They are offered only while the `experiments` [developer switch](#developer-switches) is on, off by default: the endpoint builds its server for each request and reads the switch each time, so turning it on or off changes the tools the agent's next `tools/list` returns, and a call to one while it is off is refused as an unknown tool. Seven of them carry no read-only hint, so the agent's client asks its user before calling them:

- `experiments` (read-only): the experiments, the one changed last first.
- `experiment` (read-only): one experiment with its tests, the newest last, each with its state, estimate and, once done, its result. The agent reads it again to see a test it planned running, done or failed.
- `experiment_open`: opens an experiment, from a suggestion of the hub when `suggestionId` is given, with the `question` the agent wants to answer when it gives one (optional; a blank one is refused).
- `experiment_question`: sets the `question` of an experiment, replacing the one before, with `{ experimentId, question }` (a blank one is refused). It is how the agent names what it wants to find out on an experiment the user opened in the hub, which starts with none. It spends nothing and changes no test; an unknown experiment is a tool error.
- `test_plan`: stores a test as `planned` with the cost the record holds for the model requests of the parts chosen; it launches nothing and spends nothing. The agent tells the user to open the test in the hub. An optional `expects` (a blank one is refused) says what the agent expects the test to show; the hub shows it beside the plan.
- `test_repeat`: plans a new test with the definition of an earlier one, its `expects` included, and a fresh estimate; it too only plans.
- `canvas` (read-only): the cards on an experiment's canvas, each with its kind, place, size, data and, on a `choose_one` card, the `choice` the user made in the hub and, on any card, the `comment` the user wrote on it (`null` until they do). The agent reads it here: there is no chat, so nothing the agent answers is shown in the hub.
- `canvas_place`, `canvas_change`, `canvas_remove`: place a card, move or resize it or replace its data (the same kind), and remove it. A card is one of the prebuilt kinds `requirements`, `replay_plan`, `progress`, `result`, `text_before_now`, `choose_one` and `conclusion`, each with its own `data`, or `built`, a view the agent writes: `data` is `{ title, html }`, a title of at most 120 characters and an HTML document of at most 100,000 characters (a longer one is refused by the tool's schema). The hub draws it in the same card frame with the badge "Built by your agent", inside an `<iframe>` with an empty `sandbox` (no scripts, no forms, no popups, no navigation of the hub, no access to its page or its token) and a `srcdoc` whose head, written by the hub, carries `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:` before anything the agent wrote, and the hub's fonts and colors as CSS. The agent writes markup and inline CSS, and images as `data:` URLs; the four that show a test name it by `testId` (a test of the same experiment) and are drawn from the stored test, never from numbers the agent gives. `x`, `y`, `w` and `h` are optional (left out, the card goes in the next free place of a grid). The last write wins: there is no version check. Changing the data of a `choose_one` card clears the user's choice.

There is no tool that runs a test: the user confirms the spend in the hub, which starts a planned test through `POST /experiments/tests/{testId}/start` (see [the hub's experiment routes](#the-experiment-routes)).

A test writes to `experiments.duckdb` beside the hub database, never to the author's record or the analyses. The agent token cannot start a test: it reaches only the `observability` scope, and the start route is in no scope.

The hub remembers, in memory only, when the latest authenticated request reached the endpoint since the backend started (a request with no token or a wrong one does not count), because the endpoint keeps no sessions and this is all it can say about an agent. `GET /observability/agent` answers `{ lastRequestAt }`, an ISO 8601 instant, or `null` when there was none since the backend started. The Settings screen reads it while it is open and shows "Agent connected" with the time of that request, or "No agent yet".

It needs the bearer token like every route. The agent does not use the hub token: the hub derives an **agent token** from it (HMAC-SHA256 of `agent:observability` keyed by the hub token, like a module's token) and writes it to the file `agent-token`, next to `hub-token` in the hub's user-data folder (`%APPDATA%\stylistic-hub\agent-token`, checked at each start and rewritten when the hub token changed). It reaches only the `observability` scope, so with it an agent can read the record and nothing else; a new hub token renews it. It counts only on the HTTPS access: the local plain-HTTP access for plugins refuses it, as it refuses the hub token.

Configuration for Claude Code, in a `.mcp.json` (the configuration holds no secret: the `headersHelper` command reads the token file each time it connects):

```json
{
  "mcpServers": {
    "stylistic-hub": {
      "type": "http",
      "url": "https://localhost:41730/api/v1/observability/mcp",
      "headersHelper": "powershell -NoProfile -Command \"'{' + [char]34 + 'Authorization' + [char]34 + ':' + [char]34 + 'Bearer ' + (Get-Content -Raw (Join-Path ([Environment]::GetFolderPath('ApplicationData')) 'stylistic-hub\\agent-token')).Trim() + [char]34 + '}'\""
    }
  }
}
```

Keep the file out of git (a line `.mcp.json` in `.gitignore`, or the user-scoped configuration) even though it holds no secret, since it names this machine's folder. The hub's certificate must be trusted by the agent's runtime, as it is by Windows after the hub's first start.

## Modules

`GET /modules` answers `{ modules: [{ id, version }] }`: each module the hub serves at `/m/<id>/` and the `<Version>` of its `manifest.xml`, read when the server started. A task pane can compare it with its own version and offer a reload when a newer one is served.

## Diagnostics

`POST /diagnostics/apply-failures` reports a suggestion the task pane could not apply in Word: `{ suggestionId, documentId, reason: "not-found" | "covered-by-existing-cc" | "command-error", stage: "context" | "anchor" | "unknown", message, observedText?, rebasedContext?, observedTextUnavailable?: "anchor-not-found" | "read-failed", appliedBefore?, addinVersion, host: { platform, version } }`, unknown fields refused. `reason` says why: the text was not found, an existing content control already covers it, or a Word command failed (then `stage` is `unknown` and `message` is the command error). `stage` says where the search failed: the `context` in the document body, or the `anchor` inside that context. `message` is at most 500 characters; `observedText` (what the task pane read where the suggestion was expected) and `rebasedContext` (the context as rebased in this batch, sent only when the task pane searched it after the stored context missed) at most 4000 each; `addinVersion` and each `host` field at most 64. `observedTextUnavailable` says why `observedText` is missing (the search did not locate the anchor, or reading failed) and is refused unless `stage` is `context` and `observedText` is absent. `appliedBefore` lists, oldest first, up to 200 ids of the suggestions this batch applied before this one. A valid report answers `202` with no body, whether the hub stored those suggestions or not, so the task pane can fire and forget.

The add-in decides whether it sends reports, with a setting of its own; the hub has no switch and writes every valid report it receives. Each line holds excerpts of the document. Each report becomes one JSON line in `addin-apply-failures.log` in the hub's logs folder, which Export diagnostics includes: the report, `time`, `known`, and, when the hub stored the suggestion, `stored`, the suggestion with every field and its `analysisId`, `chunkId` and `documentId`. Each `appliedBefore` id becomes `{ suggestionId, known, stored? }` the same way. An unknown id is logged with `"known": false`. At 5 MB the file becomes `addin-apply-failures.1.log`, replacing the previous one.

## Scopes

Each route belongs to one scope, the group a module declares in its `component.json` `requires.scopes` ([add-in contract](addin-contract.md#modules)). A module's token on a route outside its scopes gets `401 unauthorized`, the same problem as a wrong token. Scopes limit a module's mistakes, not a hostile module: every module and the root add-in share one origin (on the HTTPS access), and any `taskpane.html`, with the token it carries, is fetchable without authentication, so a module can read another module's token.

| Scope | Routes |
|---|---|
| `status` | `GET /status` |
| `documents` | `GET /documents`, `GET /documents/{documentId}`, `PUT /documents/{documentId}/profile`, `POST /documents/{documentId}/profile/proposal`, `POST /documents/{documentId}/profile/proposal/stream`, `PUT /documents/{documentId}/title` |
| `analyses` | `POST /documents/{documentId}/analyses`, `GET /analyses/{analysisId}`, `POST /analyses/{analysisId}/cancel` |
| `feedback` | `POST /feedback`, `GET /feedback/{feedbackId}` |
| `preferences` | `GET /preferences`, `PUT /preferences`, `GET /preferences/fast-mode`, `PUT /preferences/fast-mode` |
| `modules` | `GET /modules` |
| `diagnostics` | `POST /diagnostics/apply-failures` |
| `observability` | `GET /observability/totals`, `/breakdown`, `/series`, `/author`, `/analyses`, `/requests`, `/suggestions`, `/analyses/{analysisId}` and `/agent` |
| none (hub token only) | `GET /developer/switches`, `PUT /developer/switches`, `GET /analyses?status=running`, `GET /profile/proposal/capabilities`, `GET /pipeline`, `PUT /pipeline/steps/{step}/options/{option}`, `DELETE /pipeline/models`, `POST /experiments`, `GET /experiments`, `GET /experiments/{experimentId}`, `GET /experiments/{experimentId}/canvas`, `POST /experiments/{experimentId}/close`, `GET /experiments/tests/{testId}/record`, `POST /experiments/cards/{cardId}/choice`, `POST /experiments/cards/{cardId}/comment`, `POST /experiments/tests/{testId}/start` |

The agent token reaches the `observability` scope only, `/observability/mcp` included. It can plan a test there but never start one: starting spends model tokens, and only the hub token reaches that route.

### The experiment routes

The Experiments screen reads the experiments the agent opened and starts the tests the agent planned, and the Datasets screen opens an experiment from a recorded suggestion. Only the hub token reaches these routes; a module's or the agent's token gets `401`.

- `POST /experiments` with `{ name, suggestionId }` (a non-empty name and the id of a suggestion of the hub; unknown fields are refused) starts an experiment from that suggestion and answers `201` with `{ id }`, the new experiment's id, which is what the hub's window needs to open its page. The hub reads the analysis and chunk the suggestion was stored with and the part from the record; `404 not_found` for a suggestion the hub does not have or the record does not place in a part, with nothing stored. This is the same opening as the agent's `experiment_open` tool, reached with the hub token alone.
- `GET /experiments` answers `200` with `{ experiments }`, the one changed last first, each `{ id, name, state, problem, question, createdAt, updatedAt, kept, testsRun, planned, cost }`: `question` is what the agent wants to find out, `null` until it says (older hub servers omit it, which this hub reads as `null`); `kept` is the headline of the newest Conclusion card on the canvas once the experiment is closed, `null` before or when there is none; `testsRun` counts the tests that are not `planned`, `planned` those still waiting for the user, `cost` what the finished tests spent.
- `GET /experiments/{experimentId}` answers `200` with the experiment and its `tests`, the newest last, each with its `state` (`planned`, `running`, `done` or `failed`), `expects` (what the agent expects the test to show, `null` when it said nothing; older hub servers omit it, which this hub reads as `null`), `estimate`, `result` (the counts of the comparison per part and what was spent) and `error`. `404 not_found` for an unknown id.
- `GET /experiments/{experimentId}/canvas` answers `200` with `{ cards }`, oldest first, each `{ id, experimentId, kind, data, x, y, w, h, choice, comment, createdAt, updatedAt }`. `404 not_found` for an unknown experiment.
- `POST /experiments/cards/{cardId}/choice` with `{ choice }` stores the option the user picked on a `choose_one` card and answers `200` with the card; the agent reads it with the `canvas` tool. `404 not_found` for an unknown card, `409 conflict` for a card that is not a choice or an option it does not have.
- `POST /experiments/cards/{cardId}/comment` with `{ comment }` (1 to 2,000 characters) stores what the user wrote on a card of any kind, replacing the comment before (one per card, the last write wins), and answers `200` with the card; the agent reads it with the `canvas` tool. It is not a chat: no thread, and no reply is stored or shown. The agent has no tool to write it. `404 not_found` for an unknown card, `400` for an empty or longer comment. A change to the card's data by the agent keeps the comment.
- `POST /experiments/{experimentId}/close` is the user's "Finish session": it sets the experiment `closed` and answers `200` with the experiment and its tests. `404 not_found` for an unknown experiment, `409 conflict` for one already closed. Closing keeps everything: a closed experiment is still read, its canvas still opens, and it still takes new tests exactly as an open one does (the state marks it done, it is not a lock). There is no route that reopens it.
- `GET /experiments/tests/{testId}/record` answers `200` with what the tests' record kept of that test, in the shape of `GET /observability/analyses/{analysisId}` (spans and suggestions, `status` and `documentTitle` `null`): empty for a test that has not run. The result screens build the text before and now and the step detail from it; no number comes from anywhere but the hub. `404 not_found` for an unknown test.
- `POST /experiments/tests/{testId}/start` starts a `planned` test and answers `200` with it `running`; it ends `done` or `failed`, with no retry, and the screen reads it again until then. `404 not_found` for an unknown test and `409 conflict` for one already run: a test never runs twice, the agent plans a repeat instead.

`GET /openapi.json` is in no scope: only the hub token reads it.

## Errors

Every error is `application/problem+json` (RFC 9457): `{ type, title, status, detail, code }`. Branch on `code`; show `detail`.

| `code` | Status | When |
|---|---|---|
| `unauthorized` | 401 | The token is missing, empty or wrong, the header is not `Bearer`, or a module's token is outside the module's scopes |
| `validation_failed` | 400, 415, 422 | The body or a path parameter does not match the contract, or the body is malformed JSON (400) or not JSON (415); a pipeline option refused its value (422); `detail` names what is wrong. The analysis request and its chunks refuse fields the contract does not name |
| `not_found` | 404 | No such analysis, document, feedback or suggestion (or the record does not place the suggestion in a part), no such experiment, test or card, or no such route |
| `no_model` | 409 | An analysis or a profile proposal was requested before a model was chosen in the hub |
| `conflict` | 409 | A profile save used an `expectedUpdatedAt` that is no longer current: the profile changed since the editor loaded it |
| `payload_too_large` | 413 | The body is over 10 MB |
| `internal_error` | 500 | The hub failed; `detail` carries the message |

A model provider's failure is not an HTTP error: the analysis is accepted, and the chunk that failed carries the provider's message in `error`.

## Restarts

Analyses and feedback live in the hub's database, not in memory: after a hub restart, an analysis in progress resumes and finishes, and one whose run cannot finish is reported as `failed` with the reason, never as `404`.
